import { TestBed } from '@angular/core/testing';

import { GRAPHQL_ENDPOINT } from './graphql-endpoint.token';

describe('GRAPHQL_ENDPOINT', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('provides the default app graphql endpoint', () => {
    TestBed.configureTestingModule({});

    expect(TestBed.inject(GRAPHQL_ENDPOINT)).toBe('/api/graphql');
  });
});
