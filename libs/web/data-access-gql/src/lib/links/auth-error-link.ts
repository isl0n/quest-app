import { Injector, inject } from '@angular/core';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { ErrorLink } from '@apollo/client/link/error';

import {
  getAuthToken,
  LogoutService
} from '@quest-app/web-util-auth';

function isUnauthorizedStatusCode(error: unknown): boolean {
  if (
    typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    typeof error.statusCode === 'number'
  ) {
    return error.statusCode === 401;
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof error.status === 'number'
  ) {
    return error.status === 401;
  }

  return false;
}

function hasUnauthorizedGraphQlError(error: unknown): boolean {
  if (!CombinedGraphQLErrors.is(error) || !Array.isArray(error.errors)) {
    return false;
  }

  return error.errors.some(
    (graphQLError) =>
      graphQLError.extensions?.['code'] === 'UNAUTHENTICATED'
  );
}

export function createAuthErrorLink(): ErrorLink {
  const injector = inject(Injector);

  return new ErrorLink(({ error }) => {
    if (!hasUnauthorizedGraphQlError(error) && !isUnauthorizedStatusCode(error)) {
      return;
    }

    if (!getAuthToken()) {
      return;
    }

    const logoutService = injector.get(LogoutService);

    void logoutService.logout({
      reason: 'expired',
      preserveReturnUrl: true
    });
  });
}
