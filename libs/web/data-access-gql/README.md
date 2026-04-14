# web-data-access-gql

Apollo Client and GraphQL data-access infrastructure for the `web` application.

## Responsibilities

This library is responsible for GraphQL client integration on the frontend:

- Apollo Client provider setup
- GraphQL endpoint configuration
- auth middleware for attaching JWT bearer token
- auth error handling for unauthorized responses
- foundation for GraphQL documents and generated client code

## Public API

This library exposes only the minimal public API required by the application shell:

- `provideWebDataAccessGql`
- `GRAPHQL_ENDPOINT`

Internal Apollo links and implementation details are intentionally kept private.

## Notes

- This is a `data-access` library, not a UI library.
- No Angular components, templates, or styles should live here.
- GraphQL operations and generated types/hooks can be added here in the next steps if we decide to keep all GraphQL client code in one place.

## Usage

Used by the `web` app in `app.config.ts` to register Apollo Client providers.