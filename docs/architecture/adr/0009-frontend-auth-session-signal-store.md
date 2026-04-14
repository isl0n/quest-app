# ADR 0009 — Frontend auth session via NgRx Signal Store in eager data-access layer

**Date:** 2026-03-07  
**Status:** Accepted  
**Updated:** 2026-03-07

## Context
At WS-FE-1 / 6.10 we need a real auth-session baseline on the frontend:
- token persistence in `localStorage`;
- hydration of current user via GraphQL `me`;
- guards and AppShell should use hydrated session state;
- route flicker on refresh with stored token should be avoided.

At the same time, our Nx module boundaries matter:
- `web-feature-*` may be lazy-loaded by routes;
- `app.config.ts` must not statically import a lazy feature library;
- `web-util-*` should stay leaf-like and must not depend on GraphQL/Apollo/data-access libs.

The auth GraphQL client and the auth session store also reference each other conceptually:
- Apollo auth link needs the current access token;
- auth session store uses Apollo for `login` and `me` hydration.

## Decision
1) Auth session state is implemented with **NgRx Signal Store** in a new eager library: `libs/web/data-access-auth`.
2) `libs/web/util-auth` defines only the cross-cutting contract (`AUTH_SESSION` + `AuthSessionPort`), guards, redirects and storage helpers.
3) The application root binds `AUTH_SESSION` to the real store via `provideWebDataAccessAuth()`.
4) Root app bootstraps session hydration and shows a stable loading state while a persisted token is being validated.
5) Guards call `ensureHydrated()` before deciding access/redirects.
6) Apollo links must **not eagerly inject** `AuthSessionService` while `APOLLO_OPTIONS` is being created.
   - auth header reads token from storage helper;
   - unauthorized handler resolves `AuthSessionService` lazily via `Injector.get(...)` only when an error actually occurs.

## Consequences
### Positive
- We keep lazy route boundaries intact: `app.config.ts` no longer imports from `web-feature-auth`.
- We keep GraphQL-driven auth session logic out of `util`.
- The app gets one source of truth for `token` + hydrated `me`.
- Refresh with stored token no longer relies on raw JWT payload only; guards wait for hydration.
- Apollo client bootstrap no longer forms a DI cycle with the auth session store.

### Negative
- There is an extra abstraction layer (`AUTH_SESSION` port) to keep module boundaries clean.
- Session logic is split across two libs:
  - `web-data-access-auth`: real store implementation;
  - `web-util-auth`: contract + guards + redirects + logout helper.
- `package-lock.json` must be regenerated locally after adding `@ngrx/signals`.
- Token access in auth link is intentionally done through storage helper, not through injected session facade.

## Alternatives considered
1) **Keep plain Angular `signal()` service in `web/util-auth`**  
   Rejected: does not satisfy the agreed baseline of NgRx Signal Store.

2) **Place `AuthStore` in `web-feature-auth` and bind it in `app.config.ts`**  
   Rejected: static imports from a lazy-loaded library violate Nx lazy boundaries.

3) **Move all auth session logic into `web/util-auth`**  
   Rejected: util layer would become coupled to GraphQL/Apollo and effectively stop being leaf-like.

4) **Inject `AuthSessionService` directly inside Apollo link factory**  
   Rejected: this creates a circular dependency during `APOLLO_OPTIONS` creation:
   `AuthSessionService -> AUTH_SESSION -> AuthStore -> Apollo -> APOLLO_OPTIONS -> AuthSessionService`.
