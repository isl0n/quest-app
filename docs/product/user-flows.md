# User Flows — quest-app

**Last updated:** 2026-03-18  
**Purpose:** Describe end-to-end user journeys (product/UX perspective) to align FE/BE/QA and enable parallel development.  
**Roles:** USER, ADMIN (see `docs/product/roles-capabilities.md`)

Related:
- Frontend screens spec: `docs/product/frontend-screens.md`
- Domain language: `docs/architecture/domain-model.md`
- API contract: `docs/architecture/api-contract.md`
- Error behavior: `docs/architecture/error-model.md`

---

## Personas

### USER
Wants to browse available quests, pass them, and see **only their own** results.

### ADMIN
Wants to manage users, manage the quest catalogue, review active results, and inspect archives.

---

## Conventions

Each flow includes:
- Goal
- Preconditions
- Steps
- Expected result
- Errors / edge cases
- Definition of Done (DoD)

---

## USER flows (MVP)

### U1 — Login
**Goal:** Obtain session and enter the app.

**Preconditions**
- User exists (created by admin or seeded).
- API reachable via `/api/graphql` through web proxy.

**Steps**
1. Open `/login`.
2. Enter email + password.
3. Submit.
4. App stores token and loads `me`.
5. Redirect to `returnUrl`, if it exists; otherwise redirect to `/profile`.

**Expected result**
- Token is stored (localStorage).
- User is considered authenticated.
- UI shows AppShell and lands on the protected home route.

**Errors / edge cases**
- Invalid credentials → show “Invalid email or password.”, stay on login.
- Rate limited → show “Too many requests. Try again later.”, stay on login.
- API unavailable → show generic retryable error.

**DoD**
- Successful login redirects to `returnUrl` when it is present; otherwise to `/profile`.
- Errors follow `error-model.md`.

---

### U2 — Browse quests (list)
**Goal:** See available quests.

**Preconditions**
- Authenticated.

**Steps**
1. Open `/quests`.
2. App calls `quests` list query.
3. User sees list of quest cards.

**Expected result**
- Quests list rendered.
- USER sees only **published** quests (`isDraft = false`).
- Empty state shown if no quests.

**Errors / edge cases**
- Token expired → logout + redirect to `/login` with “Session expired…” snackbar.
- API error → show error state with retry.

**DoD**
- Loading/error/empty states implemented.
- Clicking a quest navigates to `/quests/:id`.

---

### U3 — Pass quest
**Goal:** Complete a quest and receive a score.

**Preconditions**
- Authenticated.
- Quest exists.
- USER can start only published quests (`isDraft = false`). ADMIN can also preview draft quests.

**Steps**
1. Open `/quests/:id` and load `questPassStatus(id)`.
2. If status is `AVAILABLE` or `DRAFT_ADMIN_PREVIEW`, show CTA to start. If status is `ALREADY_COMPLETED`, block start and suggest going to results/profile.
3. User clicks “Пройти квест” **или** opens `/quests/:id/play` directly.
4. App loads pass DTO via `questForPass(id)`.
5. User answers questions (respect order and `multiCorrect` flag if present).
6. User submits.
7. App calls `questPass(input)`.
8. App shows score + action to go to profile.

**Expected result**
- For published quest: result is created server-side.
- For ADMIN preview of draft quest: score is returned, but result is not persisted.
- User sees score summary and can proceed to `/profile`.

**Errors / edge cases**
- Quest not found → show Not Found page/state.
- Quest is draft → API returns Not Found (USER must not see drafts).
- Validation error (incomplete answers) → show actionable message.
- Conflict: quest already completed → show message like “Quest already completed” and suggest going to results.
  - This can happen because a user may be limited to one active result per quest.
- Forbidden (unexpected) → show “Not enough permissions.”
- Token expired mid-flow → logout + redirect.

**DoD**
- Pass flow works end-to-end.
- Submission is disabled while request is in progress.
- After success, user can navigate to results.

---

### U4 — View my results
**Goal:** See a feed of own results (active + archived if merged).

**Preconditions**
- Authenticated.

**Steps**
1. Open `/profile`.
2. App calls `myQuestTotalResults(args)` (or `myQuestResults`/`myQuestResultArchives` if used separately).
3. App renders results feed with default sorting by `completedAt desc`; user may switch sorting by completion date or quest title within the loaded set.

**Expected result**
- Only the current user’s results are shown.
- Empty state if no results.

**Errors / edge cases**
- Token expired → logout + redirect.
- API error → error state with retry.

**DoD**
- Server-side scoping is trusted; UI never exposes “all results” for USER.
- Loading/error/empty states implemented.

---

### U5 — Change my password
**Goal:** Update the password for the current account without admin help.

**Preconditions**
- Authenticated.
- Current password is known to the user.

**Steps**
1. Open `/profile`.
2. Click `Сменить пароль`.
3. App opens `/profile/password`.
4. Enter current password, new password, and confirmation.
5. Submit the form.
6. App calls `changeMyPassword(input)`.
7. On success, app shows confirmation and returns to `/profile`.

**Expected result**
- Password is updated for the current authenticated user.
- User returns to `/profile`.

**Errors / edge cases**
- Current password is invalid → keep the user on the page and show a field-level error.
- New password confirmation does not match → block submit locally.
- API unavailable → show generic retryable error.

**DoD**
- Self-service password change works end-to-end for an authenticated user.
- Invalid current password is mapped to a clear field error.
- Success returns the user back to `/profile`.

---

## ADMIN flows (current MVP slice)

### A1 — Admin access & navigation
**Goal:** Enter admin area.

**Preconditions**
- Authenticated as ADMIN.

**Steps**
1. Navigate to admin-only screens from AppShell menu.
2. App checks RoleGuard(ADMIN) (UX) before entering admin-only routes.

**Expected result**
- Admin-only screens rendered.

**Errors / edge cases**
- If USER opens an admin-only route directly → show “Not enough permissions.” and route away (UX), and API must also enforce 403.
- Token expired → logout + redirect.

**DoD**
- Admin-only menu items are visible only to ADMIN.
- Direct URL access is handled gracefully.

---

### A2 — Manage users and user results
**Goal:** Create users, inspect a user, reset password, and archive that user’s active results.

**Preconditions**
- ADMIN role.

**Steps**
1. Open `/users`.
2. View users list.
3. Create user (email, password, role).
4. Open the user card `/users/:id`.
5. Reset password for the user from the card.
6. Archive a selected active result from the user card.
7. Optionally open `/users/:id/edit`, change `userName`, `email`, or `role`, and save the form.

**Expected result**
- User is created and visible in list.
- Password reset works from the user card.
- Archived result disappears from the active results block and becomes available on `/archive`.
- `/users/:id/edit` saves changes and returns back to the user card.

**Errors / edge cases**
- Duplicate email or userName → validation/conflict message; highlight the corresponding field if possible.
- Forbidden (should not happen for ADMIN) → show error.

**DoD**
- Create user works end-to-end.
- Reset password works end-to-end.
- Archiving from the user card works end-to-end.
- Form has field validation + API error mapping.

---

### A3 — Manage quests and quest results
**Goal:** Review the quest catalogue, inspect active results on a quest, and archive them.

**Preconditions**
- ADMIN role.

**Steps**
1. Open `/quests`.
2. Review the admin quest list (including draft indicator); open a quest by clicking its card.
3. Open `/quests/:id`.
4. If needed, follow the creator link from the quest card to `/users/:id`.
5. Review active results for that quest.
6. Archive a selected quest result from the quest card.
7. Delete the current quest from the quest card when it is no longer needed.
8. Open `/quests/add`, create a new quest, and verify redirect to the created quest card.
9. Open `/quests/:id/edit`, update title/description and, when needed, publish or return the quest to draft state.
10. Save changes and verify redirect back to `/quests/:id`.

**Expected result**
- Admin sees all quests, including drafts.
- Admin opens quest details directly by clicking the quest card in `/quests`.
- On the quest card, the creator name links to the creator user card.
- Archived result disappears from the quest card active results list and becomes available on `/archive`.
- Deleting a quest happens from the quest card and returns the admin to `/quests` after success.
- Quest create works end-to-end and the new quest opens on its card as a draft.
- Quest edit works end-to-end for basic fields (`title`, `description`, `isDraft`) and returns to the quest card after save.

**Errors / edge cases**
- Quest not found → show Not Found page/state.
- Forbidden (should not happen for ADMIN) → show error.
- Duplicate quest title (including case-only duplicates) → keep user on the form, highlight `title`, show validation message. Current slice relies on API-level enforcement; DB hardening is planned separately.

**DoD**
- Quest list and quest card work end-to-end for ADMIN.
- Navigation from quest list card to quest details works end-to-end.
- Creator link from quest card to user card works for ADMIN.
- Archiving from the quest card works end-to-end.
- Deleting a quest from the quest card works end-to-end with confirmation.
- Quest create works end-to-end with redirect to the created draft quest card.
- Quest edit works end-to-end for the basic quest form and publication toggle.

---

## Non-functional UX requirements (applies to all flows)

1. Each page has: **Loading / Error / Empty** states.
2. On AUTH token failure: clear token and redirect to `/login`.
3. No unsafe HTML rendering.
4. All network calls use typed GraphQL codegen.
