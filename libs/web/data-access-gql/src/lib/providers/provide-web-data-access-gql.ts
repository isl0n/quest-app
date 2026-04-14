import { provideHttpClient } from '@angular/common/http';
import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
} from '@angular/core';
import { ApolloLink, InMemoryCache } from '@apollo/client';
import { provideApollo } from 'apollo-angular';
import { HttpLink } from 'apollo-angular/http';

import { createAuthErrorLink } from '../links/auth-error-link';
import { createAuthLink } from '../links/auth-link';
import { GRAPHQL_ENDPOINT } from '../tokens/graphql-endpoint.token';

export function provideWebDataAccessGql(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideHttpClient(),
    provideApollo(() => {
      const httpLink = inject(HttpLink);
      const endpoint = inject(GRAPHQL_ENDPOINT);

      const http = httpLink.create({ uri: endpoint });
      const auth = createAuthLink();
      const authError = createAuthErrorLink();

      return {
        link: ApolloLink.from([authError, auth, http]),
        cache: new InMemoryCache(),
      };
    }),
  ]);
}
