import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { of, throwError, type Observable } from 'rxjs';

import {
  QuestResultOrderField,
  type QuestResultListArgs,
  SortOrder
} from '@quest-app/web-data-access-gql';

import type { LoadState, UserActiveResultItem } from './user-results.store';
import { UserResultsStore } from './user-results.store';

const USER_RESULT_ITEM: UserActiveResultItem = {
  id: 'result-1',
  completedAt: '2026-03-29T12:00:00.000Z',
  score: 92,
  questId: 'quest-1',
  quest: {
    title: 'Лабиринт дракона'
  }
};

const USER_RESULTS_PAGE = {
  questResultsPage: {
    items: [USER_RESULT_ITEM],
    totalCount: 11
  }
};

interface UserResultsStoreUnderTest {
  userId(): string | null;
  items(): UserActiveResultItem[];
  totalCount(): number;
  loadState(): LoadState;
  errorMessage(): string | null;
  pageIndex(): number;
  pageSize(): number;
  queryArgs(): QuestResultListArgs | null;
  pageNumber(): number;
  canGoPreviousPage(): boolean;
  canGoNextPage(): boolean;
  load(userId: string): Promise<void>;
  reload(): Promise<void>;
  reset(): void;
  setPageIndex(pageIndex: number): Promise<void>;
  setPageSize(pageSize: number): Promise<void>;
  goToPreviousPage(): Promise<void>;
  goToNextPage(): Promise<void>;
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

function setupUserResultsStore(options?: {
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
    store: TestBed.inject(UserResultsStore) as UserResultsStoreUnderTest,
    apolloMock
  };
}

describe('UserResultsStore', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('loads user results, trims route id and builds default query args', async () => {
    const { store, apolloMock } = setupUserResultsStore({
      queryResults: [of({ data: USER_RESULTS_PAGE })]
    });

    await store.load('  user-1  ');

    expect(apolloMock.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          args: {
            skip: 0,
            take: 5,
            orderBy: [
              {
                field: QuestResultOrderField.CompletedAt,
                direction: SortOrder.Desc
              },
              {
                field: QuestResultOrderField.Score,
                direction: SortOrder.Desc
              },
              {
                field: QuestResultOrderField.Id,
                direction: SortOrder.Desc
              }
            ],
            filter: {
              userId: 'user-1'
            }
          }
        },
        fetchPolicy: 'network-only'
      })
    );
    expect(store.userId()).toBe('user-1');
    expect(store.queryArgs()).toEqual({
      skip: 0,
      take: 5,
      orderBy: [
        {
          field: QuestResultOrderField.CompletedAt,
          direction: SortOrder.Desc
        },
        {
          field: QuestResultOrderField.Score,
          direction: SortOrder.Desc
        },
        {
          field: QuestResultOrderField.Id,
          direction: SortOrder.Desc
        }
      ],
      filter: {
        userId: 'user-1'
      }
    });
    expect(store.items()).toEqual([USER_RESULT_ITEM]);
    expect(store.totalCount()).toBe(11);
    expect(store.loadState()).toBe('ready');
    expect(store.errorMessage()).toBeNull();
    expect(store.pageNumber()).toBe(1);
    expect(store.canGoNextPage()).toBe(true);
  });

  it('resets to idle state when route user id is blank and skips querying', async () => {
    const { store, apolloMock } = setupUserResultsStore({
      queryResults: [of({ data: USER_RESULTS_PAGE })]
    });

    await store.load('user-1');
    await store.load('   ');

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.userId()).toBeNull();
    expect(store.queryArgs()).toBeNull();
    expect(store.items()).toEqual([]);
    expect(store.totalCount()).toBe(0);
    expect(store.loadState()).toBe('idle');
    expect(store.errorMessage()).toBeNull();
  });

  it('navigates to the next page and keeps user-scoped query mapping', async () => {
    const { store, apolloMock } = setupUserResultsStore({
      queryResults: [of({ data: USER_RESULTS_PAGE }), of({ data: USER_RESULTS_PAGE })]
    });

    await store.load('user-1');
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
                field: QuestResultOrderField.CompletedAt,
                direction: SortOrder.Desc
              },
              {
                field: QuestResultOrderField.Score,
                direction: SortOrder.Desc
              },
              {
                field: QuestResultOrderField.Id,
                direction: SortOrder.Desc
              }
            ],
            filter: {
              userId: 'user-1'
            }
          }
        }
      })
    );
    expect(store.pageIndex()).toBe(1);
    expect(store.pageNumber()).toBe(2);
  });

  it('supports previous-page navigation and page-size changes with normalized paging', async () => {
    const { store, apolloMock } = setupUserResultsStore({
      queryResults: [
        of({ data: USER_RESULTS_PAGE }),
        of({ data: USER_RESULTS_PAGE }),
        of({ data: USER_RESULTS_PAGE }),
      ],
    });

    await store.load('user-1');
    await store.goToNextPage();
    await store.goToPreviousPage();
    await store.setPageSize(10);

    expect(store.pageIndex()).toBe(0);
    expect(store.pageSize()).toBe(10);
    expect(store.canGoPreviousPage()).toBe(false);
    expect(apolloMock.query).toHaveBeenLastCalledWith(
      expect.objectContaining({
        variables: {
          args: expect.objectContaining({
            skip: 0,
            take: 10,
          }),
        },
      }),
    );
  });

  it('skips redundant paging requests and can reset back to the initial idle state', async () => {
    const { store, apolloMock } = setupUserResultsStore({
      queryResults: [of({ data: USER_RESULTS_PAGE })],
    });

    await store.load('user-1');
    await store.setPageIndex(0);
    await store.setPageSize(5);
    await store.goToPreviousPage();
    store.reset();

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.userId()).toBeNull();
    expect(store.loadState()).toBe('idle');
    expect(store.pageIndex()).toBe(0);
    expect(store.pageSize()).toBe(5);
    expect(store.items()).toEqual([]);
  });

  it('maps missing page payload into the admin-facing error state', async () => {
    const { store } = setupUserResultsStore({
      queryResults: [of({ data: { questResultsPage: null } })],
    });

    await store.load('user-1');

    expect(store.loadState()).toBe('error');
    expect(store.items()).toEqual([]);
    expect(store.errorMessage()).toBe('Не удалось получить результаты пользователя.');
  });

  it('maps query failures into an error state with user-facing message', async () => {
    const { store } = setupUserResultsStore({
      queryResults: [
        throwError(() =>
          createGraphQlError('Активные результаты пользователя временно недоступны')
        )
      ]
    });

    await store.load('user-1');

    expect(store.userId()).toBe('user-1');
    expect(store.items()).toEqual([]);
    expect(store.totalCount()).toBe(0);
    expect(store.loadState()).toBe('error');
    expect(store.errorMessage()).toBe(
      'Активные результаты пользователя временно недоступны'
    );
  });
});
