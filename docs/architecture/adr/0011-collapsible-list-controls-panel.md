# ADR 0011 — Collapsible list controls panel for filtered/sorted frontend lists

**Date:** 2026-03-08  
**Status:** Accepted

## Context
At the current frontend stage, quest-app already has one real list page (`/quests`) and will soon add more list-heavy screens:
- `/profile` (my results; optional quest filter in MVP/MVP+),
- `/users`,
- `/archive`.

These screens share the same UX problem:
- filters and sorting are useful, but a permanently expanded control panel takes too much vertical space;
- different pages should not invent different collapse/apply/reset behaviors;
- users need a compact default view while still being able to understand which filters/sort are active.

We also want a state model that is predictable for Signal Store and easy to reuse across list pages.

## Decision
1) All frontend list pages that provide filtering and/or sorting must use a shared **collapsible list controls panel** pattern.
2) On page entry, the panel is **collapsed by default**.
3) In the **collapsed** state, the panel shows:
   - a summary of the current **applied** filters/sort;
   - a noticeable visual indicator (we use the `asterisk` symbol from `Material Symbols Outlined`) when applied filters/sort differ from the panel defaults;
   - an icon-only **Refresh** action;
   - an icon-only **Reset** action;
   - an expand/collapse action.
4) In the **expanded** state, the panel shows:
   - the full filter/sort form;
   - text buttons **Apply**, **Refresh**, **Reset**.
5) The **Apply** button is shown **only in the expanded state**.
6) When the user collapses the panel, current draft changes are automatically copied to applied state and loaded immediately.
7) The collapsed summary must always reflect **applied state**, not draft edits.
8) Persistence stores only **applied view-state** (`filter`, `sort`, `pagination`, etc.).
   - Draft edits are in-memory only.
   - The "panel expanded/collapsed" UI state is not persisted.
   - After each new page entry, the panel starts collapsed even if applied filters were restored from storage.
9) Frontend list stores should use a consistent model:
   - `draftView`
   - `appliedView`
   - `isDirty`
10) The reusable shell for this pattern should live in `libs/web/ui`; feature libraries supply the concrete fields and summary content.
11) In collapsed mode, icon-only actions must provide `matTooltip` and `aria-label`.
12) The non-default-state indicator must be derived from **applied state**, not from in-progress draft edits.

## Consequences
### Positive
- List pages become more compact by default.
- The user still sees which filters/sort are active without opening the panel.
- Behavior is consistent across `/quests`, `/users`, `/archive`, and future filtered/sorted lists.
- The `draftView` / `appliedView` split makes automatic apply-on-collapse explicit and testable.
- A reusable UI shell reduces duplicated layout code while keeping business-specific filters inside feature libs.

### Negative
- Stores become slightly more complex because they now distinguish draft vs applied state.
- Each list page must provide a meaningful summary representation for collapsed mode.
- Some users may expect collapse to be purely visual; here it also acts as a commit/apply action.
- We must maintain accessibility for icon-only actions carefully.

## Alternatives considered
1) **Keep panels always expanded**  
   Rejected: wastes space on list pages and pushes main content down.

2) **Hide all controls behind a dialog/drawer**  
   Rejected: too heavy for frequent list interactions and weaker for quick re-checking current filters.

3) **Apply all filter edits immediately on every field change**  
   Rejected: makes server-driven lists noisier, causes unnecessary network requests, and weakens the purpose of the explicit Apply/Refresh/Reset actions.

4) **Persist expanded/collapsed state between visits**  
   Rejected: conflicts with the chosen UX rule that list pages should open in compact mode by default.
