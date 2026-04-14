import { TestBed } from '@angular/core/testing';
import { ApolloLink, InMemoryCache } from '@apollo/client';
import { APOLLO_OPTIONS } from 'apollo-angular';
import { HttpLink } from 'apollo-angular/http';
import { Observable } from 'rxjs';
import { vi } from 'vitest';

import { GRAPHQL_ENDPOINT } from '../tokens/graphql-endpoint.token';
import { provideWebDataAccessGql } from './provide-web-data-access-gql';

describe('provideWebDataAccessGql', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('wires endpoint, auth links, and cache into APOLLO_OPTIONS', () => {
    const createEmptyLink = () => new ApolloLink(() => new Observable());
    const httpApolloLink = createEmptyLink();
    const httpLinkMock = {
      create: vi.fn().mockReturnValue(httpApolloLink)
    };
    const fromSpy = vi.spyOn(ApolloLink, 'from');

    TestBed.configureTestingModule({
      providers: [
        { provide: GRAPHQL_ENDPOINT, useValue: '/custom/graphql' },
        { provide: HttpLink, useValue: httpLinkMock },
        provideWebDataAccessGql()
      ]
    });

    const options = TestBed.inject(APOLLO_OPTIONS);

    expect(httpLinkMock.create).toHaveBeenCalledWith({ uri: '/custom/graphql' });
    expect(fromSpy).toHaveBeenCalledWith(
      expect.arrayContaining([expect.any(ApolloLink), expect.any(ApolloLink), httpApolloLink]),
    );
    expect(options.link).toBeInstanceOf(ApolloLink);
    expect(options.cache).toBeInstanceOf(InMemoryCache);
  });

  it('falls back to the default GRAPHQL_ENDPOINT when no override is provided', () => {
    const httpLinkMock = {
      create: vi.fn().mockReturnValue(new ApolloLink(() => new Observable())),
    };

    TestBed.configureTestingModule({
      providers: [{ provide: HttpLink, useValue: httpLinkMock }, provideWebDataAccessGql()],
    });

    TestBed.inject(APOLLO_OPTIONS);

    expect(httpLinkMock.create).toHaveBeenCalledWith({ uri: '/api/graphql' });
  });
});
