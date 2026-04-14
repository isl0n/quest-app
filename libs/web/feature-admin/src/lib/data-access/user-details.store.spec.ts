import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { of, Subject, throwError, type Observable } from 'rxjs';

import { Role, type UserQuery } from '@quest-app/web-data-access-gql';

import type { AdminUserDetails, LoadState } from './user-details.store';
import { UserDetailsStore } from './user-details.store';

const USER = {
  __typename: 'User',
  id: 'user-1',
  userName: 'alice',
  email: 'alice@example.com',
  role: Role.Admin,
  _count: {
    __typename: 'UserCount',
    results: 3,
    archivedResults: 1,
    authoredQuests: 2
  }
} satisfies AdminUserDetails;

const USER_QUERY_RESULT: UserQuery = {
  __typename: 'Query',
  user: USER
};

interface UserDetailsStoreUnderTest {
  userId(): string | null;
  user(): AdminUserDetails | null;
  loadState(): LoadState;
  errorMessage(): string | null;
  isIdle(): boolean;
  isLoading(): boolean;
  isReady(): boolean;
  isNotFound(): boolean;
  hasError(): boolean;
  load(userId: string): Promise<void>;
  reload(): Promise<void>;
  reset(): void;
}

function createNotFoundError(message = 'User not found') {
  return {
    graphQLErrors: [
      {
        message,
        extensions: {
          code: 'NOT_FOUND'
        }
      }
    ]
  };
}

function createGraphQlError(message: string) {
  return {
    graphQLErrors: [
      {
        message
      }
    ]
  };
}

function setupUserDetailsStore(options?: {
  queryResults?: Array<Observable<unknown>>;
}) {
  TestBed.resetTestingModule();
  vi.restoreAllMocks();

  const apolloMock = {
    query: vi.fn()
  };

  for (const result of options?.queryResults ?? []) {
    apolloMock.query.mockReturnValueOnce(result);
  }

  TestBed.configureTestingModule({
    providers: [{ provide: Apollo, useValue: apolloMock }]
  });

  return {
    store: TestBed.inject(UserDetailsStore) as UserDetailsStoreUnderTest,
    apolloMock
  };
}

describe('UserDetailsStore', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('loads user details, trims route id and stores ready state', async () => {
    const { store, apolloMock } = setupUserDetailsStore({
      queryResults: [of({ data: USER_QUERY_RESULT })]
    });

    await store.load('  user-1  ');

    expect(apolloMock.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { id: 'user-1' },
        fetchPolicy: 'network-only'
      })
    );
    expect(store.userId()).toBe('user-1');
    expect(store.user()).toEqual(USER);
    expect(store.loadState()).toBe('ready');
    expect(store.errorMessage()).toBeNull();
    expect(store.isReady()).toBe(true);
  });

  it('switches to not-found state when admin user query resolves null', async () => {
    const { store } = setupUserDetailsStore({
      queryResults: [
        of({
          data: {
            __typename: 'Query',
            user: null
          }
        })
      ]
    });

    await store.load('user-missing');

    expect(store.userId()).toBe('user-missing');
    expect(store.user()).toBeNull();
    expect(store.loadState()).toBe('not-found');
    expect(store.errorMessage()).toBeNull();
    expect(store.isNotFound()).toBe(true);
  });

  it('maps admin query errors into user-facing error state', async () => {
    const { store } = setupUserDetailsStore({
      queryResults: [
        throwError(() =>
          createGraphQlError('Карточка пользователя временно недоступна')
        )
      ]
    });

    await store.load('user-1');

    expect(store.userId()).toBe('user-1');
    expect(store.user()).toBeNull();
    expect(store.loadState()).toBe('error');
    expect(store.errorMessage()).toBe(
      'Карточка пользователя временно недоступна'
    );
  });

  it('maps NOT_FOUND GraphQL errors into not-found state', async () => {
    const { store } = setupUserDetailsStore({
      queryResults: [throwError(() => createNotFoundError())]
    });

    await store.load('user-404');

    expect(store.userId()).toBe('user-404');
    expect(store.user()).toBeNull();
    expect(store.loadState()).toBe('not-found');
    expect(store.errorMessage()).toBeNull();
  });

  it('rejects blank route ids, leaves reload as a no-op without user id and resets to idle', async () => {
    const { store, apolloMock } = setupUserDetailsStore();

    await store.load('   ');
    await store.reload();

    expect(apolloMock.query).not.toHaveBeenCalled();
    expect(store.userId()).toBeNull();
    expect(store.user()).toBeNull();
    expect(store.loadState()).toBe('error');
    expect(store.errorMessage()).toBe('Не удалось определить пользователя.');
    expect(store.hasError()).toBe(true);

    store.reset();

    expect(store.userId()).toBeNull();
    expect(store.user()).toBeNull();
    expect(store.loadState()).toBe('idle');
    expect(store.errorMessage()).toBeNull();
    expect(store.isIdle()).toBe(true);
  });

  it('reloads the last successful user id and exposes the loading computed state', async () => {
    const firstQuery$ = new Subject<{ data: UserQuery }>();
    const secondQuery$ = new Subject<{ data: UserQuery }>();
    const { store, apolloMock } = setupUserDetailsStore({
      queryResults: [firstQuery$, secondQuery$]
    });

    const firstLoad = store.load('user-1');

    expect(store.isLoading()).toBe(true);

    firstQuery$.next({ data: USER_QUERY_RESULT });
    firstQuery$.complete();
    await firstLoad;

    const reload = store.reload();

    expect(apolloMock.query).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        variables: { id: 'user-1' }
      })
    );

    secondQuery$.next({ data: USER_QUERY_RESULT });
    secondQuery$.complete();
    await reload;

    expect(store.user()).toEqual(USER);
    expect(store.isReady()).toBe(true);
  });

  it('ignores stale responses when a newer user-details request wins the race', async () => {
    const delayedFirstQuery$ = new Subject<{ data: UserQuery }>();
    const secondQuery$ = new Subject<{ data: UserQuery }>();
    const { store } = setupUserDetailsStore({
      queryResults: [delayedFirstQuery$, secondQuery$, of({ data: USER_QUERY_RESULT })]
    });

    const firstLoad = store.load('user-old');
    const secondLoad = store.load('user-1');

    secondQuery$.next({ data: USER_QUERY_RESULT });
    secondQuery$.complete();
    await secondLoad;

    delayedFirstQuery$.next({
      data: {
        __typename: 'Query',
        user: {
          ...USER,
          id: 'user-old',
          userName: 'stale-user'
        }
      }
    });
    delayedFirstQuery$.complete();
    await firstLoad;

    expect(store.userId()).toBe('user-1');
    expect(store.user()).toEqual(USER);
    expect(store.loadState()).toBe('ready');

    store.reset();

    await store.load('user-404');

    expect(store.userId()).toBe('user-404');
    expect(store.user()).toEqual(USER);
    expect(store.loadState()).toBe('ready');
  });
});
