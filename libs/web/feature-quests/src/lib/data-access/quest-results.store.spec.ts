import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { of, throwError, type Observable } from 'rxjs';

import {
  QuestResultOrderField,
  SortOrder,
  type QuestResultListArgs,
} from '@quest-app/web-data-access-gql';
import { AuthSessionService } from '@quest-app/web-util-auth';

import type {
  LoadState,
  QuestResultsPageItem,
  QuestResultsViewState,
} from './quest-results.store';
import { QuestResultsStore } from './quest-results.store';

const QUEST_RESULT_ITEM: QuestResultsPageItem = {
  id: 'result-1',
  completedAt: '2026-03-29T12:00:00.000Z',
  score: 17,
  user: {
    id: 'user-1',
    userName: 'alice',
    email: 'alice@example.com',
  },
};

const SECOND_QUEST_RESULT_ITEM: QuestResultsPageItem = {
  id: 'result-2',
  completedAt: '2026-03-29T11:00:00.000Z',
  score: 14,
  user: {
    id: 'user-2',
    userName: 'bob',
    email: 'bob@example.com',
  },
};

const QUEST_RESULTS_PAGE = {
  questResultsPage: {
    items: [QUEST_RESULT_ITEM, SECOND_QUEST_RESULT_ITEM],
    totalCount: 12,
  },
};

interface QuestResultsStoreUnderTest {
  questId(): string | null;
  items(): QuestResultsPageItem[];
  totalCount(): number;
  loadState(): LoadState;
  errorMessage(): string | null;
  draftView(): QuestResultsViewState;
  appliedView(): QuestResultsViewState;
  effectiveDraftView(): QuestResultsViewState;
  effectiveAppliedView(): QuestResultsViewState;
  isDirty(): boolean;
  queryArgs(): QuestResultListArgs | null;
  pageNumber(): number;
  canGoPreviousPage(): boolean;
  canGoNextPage(): boolean;
  latestResult(): QuestResultsPageItem | null;
  load(questId: string): Promise<void>;
  setSorting(field: QuestResultOrderField, direction: SortOrder): void;
  applyView(): Promise<void>;
  reload(): Promise<void>;
  reset(): void;
  resetView(): Promise<void>;
  setPageIndex(pageIndex: number): Promise<void>;
  setPageSize(pageSize: number): Promise<void>;
  goToPreviousPage(): Promise<void>;
  goToNextPage(): Promise<void>;
}

function setupQuestResultsStore(options?: {
  isAdmin?: boolean;
  queryResults?: Array<Observable<unknown>>;
}) {
  TestBed.resetTestingModule();
  vi.restoreAllMocks();

  const apolloMock = {
    query: vi.fn(),
  };

  for (const result of options?.queryResults ?? []) {
    apolloMock.query.mockReturnValueOnce(result);
  }

  const authSessionMock = {
    isAdmin: vi.fn(() => options?.isAdmin ?? false),
  };

  TestBed.configureTestingModule({
    providers: [
      { provide: Apollo, useValue: apolloMock },
      { provide: AuthSessionService, useValue: authSessionMock },
    ],
  });

  return {
    store: TestBed.inject(QuestResultsStore) as QuestResultsStoreUnderTest,
    apolloMock,
  };
}

describe('QuestResultsStore', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('loads quest results for USER, trims route id and forces the single-result view', async () => {
    const { store, apolloMock } = setupQuestResultsStore({
      isAdmin: false,
      queryResults: [of({ data: QUEST_RESULTS_PAGE })],
    });

    await store.load('  quest-1  ');

    expect(apolloMock.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          args: {
            filter: { questId: 'quest-1' },
            skip: 0,
            take: 1,
            orderBy: [
              {
                field: QuestResultOrderField.CompletedAt,
                direction: SortOrder.Desc,
              },
            ],
          },
        },
        fetchPolicy: 'network-only',
      }),
    );
    expect(store.questId()).toBe('quest-1');
    expect(store.effectiveDraftView()).toEqual({
      pageIndex: 0,
      pageSize: 1,
      orderField: QuestResultOrderField.CompletedAt,
      orderDirection: SortOrder.Desc,
    });
    expect(store.effectiveAppliedView()).toEqual(store.effectiveDraftView());
    expect(store.isDirty()).toBe(false);
    expect(store.pageNumber()).toBe(1);
    expect(store.canGoNextPage()).toBe(false);
    expect(store.latestResult()).toEqual(QUEST_RESULT_ITEM);
  });

  it('applies admin sorting and page-size changes through query args and synced views', async () => {
    const { store, apolloMock } = setupQuestResultsStore({
      isAdmin: true,
      queryResults: [
        of({ data: QUEST_RESULTS_PAGE }),
        of({ data: QUEST_RESULTS_PAGE }),
        of({ data: QUEST_RESULTS_PAGE }),
      ],
    });

    await store.load('quest-1');
    store.setSorting(QuestResultOrderField.Score, SortOrder.Asc);
    await store.applyView();
    await store.setPageSize(7);

    expect(apolloMock.query).toHaveBeenCalledTimes(3);
    expect(apolloMock.query).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        variables: {
          args: {
            filter: { questId: 'quest-1' },
            skip: 0,
            take: 5,
            orderBy: [
              {
                field: QuestResultOrderField.Score,
                direction: SortOrder.Asc,
              },
            ],
          },
        },
      }),
    );
    expect(apolloMock.query).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        variables: {
          args: {
            filter: { questId: 'quest-1' },
            skip: 0,
            take: 7,
            orderBy: [
              {
                field: QuestResultOrderField.Score,
                direction: SortOrder.Asc,
              },
            ],
          },
        },
      }),
    );
    expect(store.appliedView()).toEqual({
      pageIndex: 0,
      pageSize: 7,
      orderField: QuestResultOrderField.Score,
      orderDirection: SortOrder.Asc,
    });
    expect(store.draftView()).toEqual(store.appliedView());
  });

  it('moves admin pagination forward and keeps view state in sync', async () => {
    const { store, apolloMock } = setupQuestResultsStore({
      isAdmin: true,
      queryResults: [
        of({ data: QUEST_RESULTS_PAGE }),
        of({ data: QUEST_RESULTS_PAGE }),
      ],
    });

    await store.load('quest-1');
    await store.goToNextPage();

    expect(apolloMock.query).toHaveBeenCalledTimes(2);
    expect(apolloMock.query).toHaveBeenLastCalledWith(
      expect.objectContaining({
        variables: {
          args: {
            filter: { questId: 'quest-1' },
            skip: 5,
            take: 5,
            orderBy: [
              {
                field: QuestResultOrderField.CompletedAt,
                direction: SortOrder.Desc,
              },
            ],
          },
        },
      }),
    );
    expect(store.appliedView().pageIndex).toBe(1);
    expect(store.draftView().pageIndex).toBe(1);
    expect(store.pageNumber()).toBe(2);
  });

  it('keeps user-only view helpers as no-ops for non-admin sessions', async () => {
    const { store, apolloMock } = setupQuestResultsStore({
      isAdmin: false,
      queryResults: [of({ data: QUEST_RESULTS_PAGE })],
    });

    await store.load('quest-1');
    store.setSorting(QuestResultOrderField.Score, SortOrder.Asc);
    await store.applyView();
    await store.setPageSize(10);
    await store.setPageIndex(3);
    await store.goToNextPage();
    await store.goToPreviousPage();

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.effectiveAppliedView()).toEqual({
      pageIndex: 0,
      pageSize: 1,
      orderField: QuestResultOrderField.CompletedAt,
      orderDirection: SortOrder.Desc,
    });
    expect(store.isDirty()).toBe(false);
  });

  it('skips redundant paging changes and reloads from reset view only when admin state changes', async () => {
    const { store, apolloMock } = setupQuestResultsStore({
      isAdmin: true,
      queryResults: [
        of({ data: QUEST_RESULTS_PAGE }),
        of({ data: QUEST_RESULTS_PAGE }),
      ],
    });

    await store.load('quest-1');
    await store.setPageIndex(0);
    await store.setPageSize(5);
    store.setSorting(QuestResultOrderField.Score, SortOrder.Asc);
    await store.resetView();

    expect(apolloMock.query).toHaveBeenCalledTimes(2);
    expect(store.appliedView()).toEqual({
      pageIndex: 0,
      pageSize: 5,
      orderField: QuestResultOrderField.CompletedAt,
      orderDirection: SortOrder.Desc,
    });
    expect(store.draftView()).toEqual(store.appliedView());
  });

  it('does not paginate past the available range and keeps previous-page no-op on the first page', async () => {
    const singlePageResults = {
      questResultsPage: {
        items: [QUEST_RESULT_ITEM],
        totalCount: 5,
      },
    };
    const { store, apolloMock } = setupQuestResultsStore({
      isAdmin: true,
      queryResults: [of({ data: singlePageResults })],
    });

    await store.load('quest-1');
    await store.goToPreviousPage();
    await store.goToNextPage();

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.pageNumber()).toBe(1);
    expect(store.canGoPreviousPage()).toBe(false);
    expect(store.canGoNextPage()).toBe(false);
  });

  it('maps null payloads into the fallback query error message', async () => {
    const { store } = setupQuestResultsStore({
      isAdmin: true,
      queryResults: [of({ data: { questResultsPage: null } })],
    });

    await store.load('quest-1');

    expect(store.loadState()).toBe('error');
    expect(store.errorMessage()).toBe('Не удалось получить результаты квеста.');
    expect(store.items()).toEqual([]);
  });

  it('resets to the initial idle state and keeps reload as a no-op without a quest id', async () => {
    const { store, apolloMock } = setupQuestResultsStore({
      isAdmin: true,
      queryResults: [of({ data: QUEST_RESULTS_PAGE })],
    });

    await store.reload();
    await store.load('quest-1');
    store.reset();

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.questId()).toBeNull();
    expect(store.loadState()).toBe('idle');
    expect(store.errorMessage()).toBeNull();
    expect(store.queryArgs()).toBeNull();
    expect(store.items()).toEqual([]);
  });

  it('resets to idle for blank quest ids and maps query failures into error state', async () => {
    const { store } = setupQuestResultsStore({
      isAdmin: true,
      queryResults: [
        throwError(() => ({
          graphQLErrors: [{ message: 'Результаты квеста временно недоступны' }],
        })),
      ],
    });

    await store.load('quest-1');

    expect(store.loadState()).toBe('error');
    expect(store.errorMessage()).toBe('Результаты квеста временно недоступны');

    await store.load('   ');

    expect(store.questId()).toBeNull();
    expect(store.items()).toEqual([]);
    expect(store.totalCount()).toBe(0);
    expect(store.loadState()).toBe('idle');
    expect(store.errorMessage()).toBeNull();
    expect(store.queryArgs()).toBeNull();
  });
});
