import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { of, throwError, type Observable } from 'rxjs';

import {
  QuestResultArchiveOrderField,
  type QuestResultArchiveListArgs,
  SortOrder
} from '@quest-app/web-data-access-gql';

import type { ArchiveViewState, LoadState } from './archive.store';

const ARCHIVE_ITEM = {
  __typename: 'QuestResultArchive',
  id: 'archive-1',
  score: 87,
  completedAt: '2026-03-29T12:00:00.000Z',
  archivedAt: '2026-03-29T13:00:00.000Z',
  reason: 'Повторное прохождение',
  user: {
    __typename: 'User',
    id: 'user-1',
    userName: 'alice'
  },
  quest: {
    __typename: 'Quest',
    id: 'quest-1',
    title: 'Лабиринт дракона'
  },
  archivedBy: {
    __typename: 'User',
    userName: 'admin'
  }
};

const ARCHIVE_PAGE = {
  __typename: 'Query',
  questResultArchivesPage: {
    __typename: 'QuestResultArchivePage',
    totalCount: 12,
    items: [ARCHIVE_ITEM]
  }
};

interface ArchiveStoreUnderTest {
  items(): typeof ARCHIVE_ITEM[];
  totalCount(): number;
  loadState(): LoadState;
  errorMessage(): string | null;
  draftView(): ArchiveViewState;
  appliedView(): ArchiveViewState;
  isDirty(): boolean;
  queryArgs(): QuestResultArchiveListArgs;
  load(): Promise<void>;
  setUserNameFilter(userNameContains: string): void;
  setQuestTitleFilter(questTitleContains: string): void;
  setArchivedByUserNameFilter(archivedByUserNameContains: string): void;
  setReasonFilter(reasonContains: string): void;
  applyView(): Promise<void>;
  setPageIndex(pageIndex: number): Promise<void>;
  setPageSize(pageSize: number): Promise<void>;
  resetView(): Promise<void>;
}

async function setupArchiveStore(options?: {
  persistedView?: unknown;
  rawPersistedView?: string;
  queryResult$?: Observable<unknown>;
}) {
  TestBed.resetTestingModule();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.resetModules();

  if (options?.rawPersistedView !== undefined) {
    localStorage.setItem('qa.view.archive', options.rawPersistedView);
  } else if (options && 'persistedView' in options) {
    localStorage.setItem('qa.view.archive', JSON.stringify(options.persistedView));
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

  const { ArchiveStore } = await import('./archive.store');

  return {
    store: TestBed.inject(ArchiveStore) as unknown as ArchiveStoreUnderTest,
    apolloMock
  };
}

describe('ArchiveStore', () => {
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

  it('restores persisted archive view state and builds trimmed query args', async () => {
    const { store } = await setupArchiveStore({
      persistedView: {
        pageIndex: 2,
        pageSize: 7,
        orderField: QuestResultArchiveOrderField.Score,
        orderDirection: SortOrder.Asc,
        userNameContains: '  alice  ',
        questTitleContains: '  dragon  ',
        archivedByUserNameContains: '  admin  ',
        reasonContains: '  retry  '
      }
    });

    expect(store.draftView()).toEqual({
      pageIndex: 2,
      pageSize: 7,
      orderField: QuestResultArchiveOrderField.Score,
      orderDirection: SortOrder.Asc,
      userNameContains: '  alice  ',
      questTitleContains: '  dragon  ',
      archivedByUserNameContains: '  admin  ',
      reasonContains: '  retry  '
    });
    expect(store.appliedView()).toEqual(store.draftView());
    expect(store.queryArgs()).toEqual({
      skip: 14,
      take: 7,
      orderBy: [
        {
          field: QuestResultArchiveOrderField.Score,
          direction: SortOrder.Asc
        }
      ],
      filter: {
        userNameContains: 'alice',
        questTitleContains: 'dragon',
        archivedByUserNameContains: 'admin',
        reasonContains: 'retry'
      }
    });
  });

  it('applies archive filters, loads page and persists effective view state', async () => {
    const { store, apolloMock } = await setupArchiveStore({
      queryResult$: of({ data: ARCHIVE_PAGE })
    });

    store.setUserNameFilter('  alice  ');
    store.setQuestTitleFilter('  Лабиринт  ');
    store.setArchivedByUserNameFilter('  admin  ');
    store.setReasonFilter('  повтор  ');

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
                field: QuestResultArchiveOrderField.ArchivedAt,
                direction: SortOrder.Desc
              }
            ],
            filter: {
              userNameContains: 'alice',
              questTitleContains: 'Лабиринт',
              archivedByUserNameContains: 'admin',
              reasonContains: 'повтор'
            }
          }
        },
        fetchPolicy: 'network-only'
      })
    );
    expect(store.loadState()).toBe('ready');
    expect(store.items()).toEqual([ARCHIVE_ITEM]);
    expect(store.totalCount()).toBe(12);
    expect(store.errorMessage()).toBeNull();
    expect(store.isDirty()).toBe(false);
    expect(JSON.parse(localStorage.getItem('qa.view.archive') ?? 'null')).toEqual(
      store.appliedView()
    );
  });

  it('syncs page navigation and persists archive pagination changes', async () => {
    const { store, apolloMock } = await setupArchiveStore({
      queryResult$: of({ data: ARCHIVE_PAGE })
    });

    await store.load();
    await store.setPageIndex(1);

    expect(apolloMock.query).toHaveBeenCalledTimes(2);
    expect(apolloMock.query).toHaveBeenLastCalledWith(
      expect.objectContaining({
        variables: {
          args: {
            skip: 5,
            take: 5,
            orderBy: [
              {
                field: QuestResultArchiveOrderField.ArchivedAt,
                direction: SortOrder.Desc
              }
            ],
            filter: undefined
          }
        }
      })
    );
    expect(store.appliedView().pageIndex).toBe(1);
    expect(store.draftView().pageIndex).toBe(1);
    expect(JSON.parse(localStorage.getItem('qa.view.archive') ?? 'null')).toEqual(
      store.appliedView()
    );
  });

  it('falls back to default view state when persisted archive state is malformed', async () => {
    const { store } = await setupArchiveStore({
      rawPersistedView: '{not-json'
    });

    expect(store.draftView()).toEqual({
      pageIndex: 0,
      pageSize: 5,
      orderField: QuestResultArchiveOrderField.ArchivedAt,
      orderDirection: SortOrder.Desc,
      userNameContains: '',
      questTitleContains: '',
      archivedByUserNameContains: '',
      reasonContains: ''
    });
    expect(store.appliedView()).toEqual(store.draftView());
    expect(store.queryArgs()).toEqual({
      skip: 0,
      take: 5,
      orderBy: [
        {
          field: QuestResultArchiveOrderField.ArchivedAt,
          direction: SortOrder.Desc
        }
      ],
      filter: undefined
    });
  });

  it('keeps archive pagination no-op when page index and size do not change', async () => {
    const { store, apolloMock } = await setupArchiveStore({
      queryResult$: of({ data: ARCHIVE_PAGE })
    });

    await store.load();
    await store.setPageIndex(0);
    await store.setPageSize(5);

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.appliedView().pageIndex).toBe(0);
    expect(store.appliedView().pageSize).toBe(5);
  });

  it('maps missing archive pages to a fallback error and resets the view to defaults', async () => {
    const { store, apolloMock } = await setupArchiveStore({
      persistedView: {
        pageIndex: 3,
        pageSize: 0,
        orderField: 'unexpected',
        orderDirection: 'unexpected',
        userNameContains: 123,
        questTitleContains: ['array'],
        archivedByUserNameContains: null,
        reasonContains: { nested: true }
      },
      queryResult$: throwError(() => ({ code: 'network-down' }))
    });

    await store.applyView();

    expect(store.loadState()).toBe('error');
    expect(store.errorMessage()).toBe('Не удалось загрузить архив результатов.');
    expect(store.items()).toEqual([]);
    expect(store.totalCount()).toBe(0);

    apolloMock.query.mockReturnValueOnce(
      of({
        data: {
          __typename: 'Query',
          questResultArchivesPage: null
        }
      })
    );

    await store.resetView();

    expect(store.draftView()).toEqual({
      pageIndex: 0,
      pageSize: 5,
      orderField: QuestResultArchiveOrderField.ArchivedAt,
      orderDirection: SortOrder.Desc,
      userNameContains: '',
      questTitleContains: '',
      archivedByUserNameContains: '',
      reasonContains: ''
    });
    expect(store.appliedView()).toEqual(store.draftView());
    expect(store.loadState()).toBe('error');
    expect(store.errorMessage()).toBe('Не удалось получить архив результатов.');
    expect(apolloMock.query).toHaveBeenLastCalledWith(
      expect.objectContaining({
        variables: {
          args: {
            skip: 0,
            take: 5,
            orderBy: [
              {
                field: QuestResultArchiveOrderField.ArchivedAt,
                direction: SortOrder.Desc
              }
            ],
            filter: undefined
          }
        }
      })
    );
    expect(JSON.parse(localStorage.getItem('qa.view.archive') ?? 'null')).toEqual(
      store.appliedView()
    );
  });
});
