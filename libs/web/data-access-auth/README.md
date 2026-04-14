# web-data-access-auth

Auth state management and application-level auth session binding for the `web` app.

## Responsibilities

This library is responsible for:

- NgRx Signal Store implementation for auth session state
- hydration of current user via GraphQL `me`
- login mutation integration
- binding `AUTH_SESSION` contract to the real store implementation

## Public API

This library exposes only:

- `provideWebDataAccessAuth`

The internal store implementation stays private to keep the eager app wiring small.

## Notes

- This is an eager `data-access` library.
- It may depend on other `data-access` libraries when composing higher-level frontend data flows.
- UI and route declarations do not belong here.
