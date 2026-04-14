import { HttpHeaders } from '@angular/common/http';
import { ApolloLink } from '@apollo/client';

import { getAuthToken } from '@quest-app/web-util-auth';

function resolveHeaders(headers: unknown): HttpHeaders {
  return headers instanceof HttpHeaders ? headers : new HttpHeaders();
}

export function createAuthLink(): ApolloLink {
  return new ApolloLink((operation, forward) => {
    const token = getAuthToken();

    if (token) {
      operation.setContext(({ headers }) => ({
        headers: resolveHeaders(headers).set('Authorization', `Bearer ${token}`),
      }));
    }

    return forward(operation);
  });
}
