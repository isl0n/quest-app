# ADR 0010 — Signal Forms allowed as a pilot for simple frontend forms

**Date:** 2026-03-07  
**Status:** Accepted

## Context
Frontend baseline in quest-app is:
- Angular standalone + lazy routes;
- Angular Material + Tailwind;
- NgRx Signal Store for frontend state;
- Reactive Forms as the conventional Angular default.

At WS-FE-2 we are implementing a small auth login form.
This form is a good candidate for a lighter signal-based approach:
- only a few fields;
- simple validation rules;
- no dynamic nested form tree;
- no complex custom controls.

At the same time, Angular Signal Forms are still experimental.
We do not want to adopt them as a global project standard too early.

## Decision
1) **Reactive Forms remain the default/baseline** form strategy in the project.
2) **Signal Forms are allowed as a pilot** for **simple standalone forms**.
3) A form is considered a valid Signal Forms candidate only when all of the following are true:
   - the form is small (roughly 1–5 fields);
   - it uses standard native controls or simple `matInput`-based fields;
   - validation is straightforward;
   - the form is local to one feature/page;
   - there is no heavy dynamic form-tree logic.
4) Signal Forms should **not** be used for now in:
   - multi-step workflows;
   - large CRUD editors;
   - heavily dynamic forms;
   - forms with many custom CVA-based controls;
   - areas where we want to avoid experimental Angular APIs.
5) When Signal Forms are used:
   - use `signal(...)` + `form(...)` as the source of truth;
   - keep validation in schema rules;
   - prefer built-in validators first;
   - reuse Zod/Standard Schema validation only when it meaningfully reduces duplication.
6) The **first pilot usage** is the frontend login form in `web/feature-auth`.

## Consequences
### Positive
- Simple forms can be written with less boilerplate.
- Validation rules stay close to the form model in one schema definition.
- Signal-based form state aligns well with the agreed frontend direction (`signal`, NgRx Signal Store).
- The login page becomes a low-risk place to evaluate the ergonomics of Signal Forms in the real repo.

### Negative
- We now support two form approaches in the repo:
  - Reactive Forms (default)
  - Signal Forms (pilot only)
- Team members must understand where Signal Forms are allowed and where they are not.
- Because Signal Forms are experimental, future Angular upgrades may require adjustments in pilot forms.

## Alternatives considered
1) **Stay with Reactive Forms everywhere**  
   Rejected for now: safe, but misses the opportunity to evaluate a promising Angular-native signal approach on low-complexity forms.

2) **Adopt Signal Forms as the default for all new forms**  
   Rejected: too early while the API is still experimental.

3) **Use template-driven forms for simple forms**  
   Rejected: less aligned with our typed/codegen-heavy frontend approach and less suitable as a long-term pattern.
