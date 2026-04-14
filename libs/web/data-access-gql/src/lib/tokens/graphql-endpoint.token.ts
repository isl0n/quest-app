import { InjectionToken } from '@angular/core';

export const GRAPHQL_ENDPOINT = new InjectionToken<string>(
  'GRAPHQL_ENDPOINT',
  {
    providedIn: 'root',
    factory: () => '/api/graphql',
  },
);
