import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { Observable, of } from 'rxjs';

import {
  Role,
  SortOrder,
  UserOrderField,
  type UserListArgs,
  type UsersQuery
} from '@quest-app/web-data-access-gql';

import type {
  LoadState,
  UsersListViewState
} from './users-list.store';

const USER_ITEM = {
  __typename: 'User',
  id: 'user-1',
  userName: 'alice',
  email: 'alice@example.com',
  role: Role.Admin
} satisfies UsersQuery['usersPage']['items'][number];

const USERS_PAGE: UsersQuery = {
  __typename: 'Query',
  usersPage: {
    __typename: 'UserPage',
    totalCount: 12,
    items: [USER_ITEM]
  }
};

interface UsersListStoreUnderTest {
  items(): UsersQuery['usersPage']['items'];
  totalCount(): number;
  loadState(): LoadState;
  errorMessage(): string | null;
  draftView(): UsersListViewState;
  appliedView(): UsersListViewState;
  selectedUserId(): string | null;
  isDirty(): boolean;
  queryArgs(): UserListArgs;
  pageNumber(): number;
  canGoPreviousPage(): boolean;
  canGoNextPage(): boolean;
  load(): Promise<void>;
  refresh(): Promise<void>;
  selectUser(userId: string | null): void;
  setUserNameFilter(userNameContains: string): void;
  setEmailFilter(emailContains: string): void;
  setRoleFilter(role: Role | null): void;
  setSorting(field: UserOrderField, direction: SortOrder): void;
  applyView(): Promise<void>;
  goToPreviousPage(): Promise<void>;
  goToNextPage(): Promise<void>;
  setPageIndex(pageIndex: number): Promise<void>;
  setPageSize(pageSize: number): Promise<void>;
  resetView(): Promise<void>;
  isEmpty(): boolean;
}

async function setupUsersListStore(options?: {
  persistedView?: unknown;
  rawPersistedView?: string;
  queryResult$?: Observable<unknown>;
}) {
  TestBed.resetTestingModule();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.resetModules();

  if (options && 'rawPersistedView' in options) {
    localStorage.setItem('qa.view.users', options.rawPersistedView ?? '');
  } else if (options && 'persistedView' in options) {
    localStorage.setItem('qa.view.users', JSON.stringify(options.persistedView));
  }

  const apolloMock = {
    query: vi.fn()
  };

  if (options?.queryResult$) {
    apolloMock.query.mockReturnValue(options.queryResult$);
  }

  TestBed.configureTestingModule({
    providers: [{ provide: Apollo, useValue: apolloMock }]
  });

  const { UsersListStore } = await import('./users-list.store');

  return {
    store: TestBed.inject(UsersListStore) as UsersListStoreUnderTest,
    apolloMock
  };
}

describe('UsersListStore', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('restores persisted admin view state and builds trimmed query args', async () => {
    const { store } = await setupUsersListStore({
      persistedView: {
        pageIndex: 2,
        pageSize: 7,
        orderField: UserOrderField.Email,
        orderDirection: SortOrder.Desc,
        userNameContains: '  alice  ',
        emailContains: '  admin@example.com ',
        role: Role.Admin
      }
    });

    expect(store.draftView()).toEqual({
      pageIndex: 2,
      pageSize: 7,
      orderField: UserOrderField.Email,
      orderDirection: SortOrder.Desc,
      userNameContains: '  alice  ',
      emailContains: '  admin@example.com ',
      role: Role.Admin
    });
    expect(store.appliedView()).toEqual(store.draftView());
    expect(store.queryArgs()).toEqual({
      skip: 14,
      take: 7,
      orderBy: [
        {
          field: UserOrderField.Email,
          direction: SortOrder.Desc
        }
      ],
      filter: {
        userNameContains: 'alice',
        emailContains: 'admin@example.com',
        role: Role.Admin
      }
    });
  });

  it('applies draft filters, loads list and keeps persisted view in localStorage', async () => {
    const { store, apolloMock } = await setupUsersListStore({
      queryResult$: of({ data: USERS_PAGE })
    });

    store.setUserNameFilter('  alice  ');
    store.setEmailFilter('  alice@example.com ');
    store.setRoleFilter(Role.Admin);

    expect(store.isDirty()).toBe(true);

    await store.applyView();

    expect(apolloMock.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          args: {
            skip: 0,
            take: 5,
            orderBy: [
              {
                field: UserOrderField.UserName,
                direction: SortOrder.Asc
              }
            ],
            filter: {
              userNameContains: 'alice',
              emailContains: 'alice@example.com',
              role: Role.Admin
            }
          }
        },
        fetchPolicy: 'network-only'
      })
    );
    expect(store.loadState()).toBe('ready');
    expect(store.items()).toEqual([USER_ITEM]);
    expect(store.totalCount()).toBe(12);
    expect(store.errorMessage()).toBeNull();
    expect(store.isDirty()).toBe(false);
    expect(JSON.parse(localStorage.getItem('qa.view.users') ?? 'null')).toEqual(
      store.appliedView()
    );
  });

  it('navigates to next page, persists synced view state and clears selected user', async () => {
    const { store, apolloMock } = await setupUsersListStore({
      queryResult$: of({ data: USERS_PAGE })
    });

    await store.load();
    store.selectUser('user-1');

    expect(store.canGoNextPage()).toBe(true);

    await store.goToNextPage();

    expect(apolloMock.query).toHaveBeenCalledTimes(2);
    expect(apolloMock.query).toHaveBeenLastCalledWith(
      expect.objectContaining({
        variables: {
          args: {
            skip: 5,
            take: 5,
            orderBy: [
              {
                field: UserOrderField.UserName,
                direction: SortOrder.Asc
              }
            ],
            filter: undefined
          }
        }
      })
    );
    expect(store.appliedView().pageIndex).toBe(1);
    expect(store.draftView().pageIndex).toBe(1);
    expect(store.pageNumber()).toBe(2);
    expect(store.selectedUserId()).toBeNull();
    expect(JSON.parse(localStorage.getItem('qa.view.users') ?? 'null')).toEqual(
      store.appliedView()
    );
  });

  it('normalizes invalid persisted state and falls back when storage JSON is malformed', async () => {
    const malformedJson = await setupUsersListStore({
      rawPersistedView: '{broken-json',
    });

    expect(malformedJson.store.appliedView()).toEqual({
      pageIndex: 0,
      pageSize: 5,
      orderField: UserOrderField.UserName,
      orderDirection: SortOrder.Asc,
      userNameContains: '',
      emailContains: '',
      role: null,
    });

    const normalized = await setupUsersListStore({
      persistedView: {
        pageIndex: -3,
        pageSize: 0,
        orderField: 'UNKNOWN',
        orderDirection: 'SIDEWAYS',
        userNameContains: 42,
        emailContains: null,
        role: 'SUPERADMIN',
      },
    });

    expect(normalized.store.draftView()).toEqual({
      pageIndex: 0,
      pageSize: 1,
      orderField: UserOrderField.UserName,
      orderDirection: SortOrder.Asc,
      userNameContains: '',
      emailContains: '',
      role: null,
    });
    expect(normalized.store.queryArgs()).toEqual({
      skip: 0,
      take: 1,
      orderBy: [
        {
          field: UserOrderField.UserName,
          direction: SortOrder.Asc,
        },
      ],
      filter: undefined,
    });
  });

  it('moves backwards, updates explicit paging values and resets back to defaults', async () => {
    const { store, apolloMock } = await setupUsersListStore({
      persistedView: {
        pageIndex: 1,
        pageSize: 5,
        orderField: UserOrderField.Role,
        orderDirection: SortOrder.Desc,
        userNameContains: 'roman',
        emailContains: '',
        role: Role.User,
      },
      queryResult$: of({ data: USERS_PAGE }),
    });

    await store.load();

    expect(store.canGoPreviousPage()).toBe(true);

    await store.goToPreviousPage();
    await store.setPageIndex(0);
    await store.setPageSize(10);
    store.setSorting(UserOrderField.Email, SortOrder.Asc);
    await store.applyView();
    await store.resetView();

    expect(apolloMock.query).toHaveBeenCalledTimes(5);
    expect(store.appliedView()).toEqual({
      pageIndex: 0,
      pageSize: 5,
      orderField: UserOrderField.UserName,
      orderDirection: SortOrder.Asc,
      userNameContains: '',
      emailContains: '',
      role: null,
    });
    expect(store.draftView()).toEqual(store.appliedView());
    expect(store.selectedUserId()).toBeNull();
  });

  it('surfaces load errors for missing pages and transport failures', async () => {
    const missingPage = await setupUsersListStore({
      queryResult$: of({ data: { usersPage: null } }),
    });

    await missingPage.store.load();

    expect(missingPage.store.loadState()).toBe('error');
    expect(missingPage.store.errorMessage()).toBe(
      'Не удалось получить список пользователей.',
    );
    expect(missingPage.store.items()).toEqual([]);
    expect(missingPage.store.totalCount()).toBe(0);
    expect(missingPage.store.isEmpty()).toBe(false);

    const networkFailure = await setupUsersListStore({
      queryResult$: new Observable((subscriber) => {
        subscriber.error('plain failure');
      }),
    });

    await networkFailure.store.load();

    expect(networkFailure.store.loadState()).toBe('error');
    expect(networkFailure.store.errorMessage()).toBe(
      'Не удалось загрузить список пользователей.',
    );
  });
});
