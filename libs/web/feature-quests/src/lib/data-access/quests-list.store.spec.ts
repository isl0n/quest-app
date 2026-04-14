import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { of, Subject, throwError, type Observable } from 'rxjs';

import {
  type QuestListArgs,
  QuestOrderField,
  SortOrder,
  type QuestsQuery
} from '@quest-app/web-data-access-gql';
import { AuthSessionService } from '@quest-app/web-util-auth';

import type {
  QuestsListStoreState,
  QuestsListViewState
} from './quests-list.store';
import { QuestsListStore } from './quests-list.store';

const QUEST_ITEM = {
  __typename: 'Quest',
  id: 'quest-1',
  title: 'Лабиринт дракона',
  description: 'Тестовый квест',
  createdAt: '2026-03-29T12:00:00.000Z',
  isDraft: false,
  author: {
    __typename: 'User',
    id: 'user-1',
    userName: 'admin'
  },
  _count: {
    __typename: 'QuestCount',
    questions: 3
  }
} satisfies QuestsQuery['questsPage']['items'][number];

const QUESTS_PAGE: QuestsQuery = {
  __typename: 'Query',
  questsPage: {
    __typename: 'QuestPage',
    totalCount: 20,
    items: [QUEST_ITEM]
  }
};

interface QuestsListStoreUnderTest {
  loadState(): QuestsListStoreState['loadState'];
  errorMessage(): string | null;
  totalCount(): number;
  draftView(): QuestsListViewState;
  appliedView(): QuestsListViewState;
  selectedQuestId(): string | null;
  view(): QuestsListViewState & { selectedQuestId: string | null };
  effectiveDraftView(): QuestsListViewState;
  effectiveAppliedView(): QuestsListViewState;
  isAdmin(): boolean;
  isDirty(): boolean;
  isLoading(): boolean;
  hasError(): boolean;
  isEmpty(): boolean;
  queryArgs(): QuestListArgs;
  pageNumber(): number;
  canGoPreviousPage(): boolean;
  canGoNextPage(): boolean;
  load(): Promise<void>;
  refresh(): Promise<void>;
  selectQuest(questId: string | null): void;
  setTitleFilter(titleContains: string): void;
  setDraftFilter(isDraft: boolean | null): void;
  setAuthorFilter(authorId: string | null): void;
  setSorting(field: QuestOrderField, direction: SortOrder): void;
  applyView(): Promise<void>;
  goToPreviousPage(): Promise<void>;
  goToNextPage(): Promise<void>;
  setPageIndex(pageIndex: number): Promise<void>;
  setPageSize(pageSize: number): Promise<void>;
  resetView(): Promise<void>;
}

async function setupQuestsListStore(options?: {
  isAdmin?: boolean;
  persistedView?: unknown;
  rawPersistedView?: string;
  queryResult$?: Observable<unknown>;
}) {
  TestBed.resetTestingModule();
  localStorage.clear();
  vi.restoreAllMocks();

  if (options?.rawPersistedView !== undefined) {
    localStorage.setItem('qa.view.quests', options.rawPersistedView);
  } else if (options && 'persistedView' in options) {
    localStorage.setItem('qa.view.quests', JSON.stringify(options.persistedView));
  }

  const apolloMock = {
    query: vi.fn()
  };

  if (options?.queryResult$) {
    apolloMock.query.mockReturnValue(options.queryResult$);
  }

  const authSessionMock = {
    isAdmin: vi.fn(() => options?.isAdmin ?? false)
  };

  TestBed.configureTestingModule({
    providers: [
      { provide: Apollo, useValue: apolloMock },
      { provide: AuthSessionService, useValue: authSessionMock }
    ]
  });

  return {
    store: TestBed.inject(QuestsListStore) as QuestsListStoreUnderTest,
    apolloMock,
    authSessionMock
  };
}

describe('QuestsListStore', () => {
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

  it('restores persisted view state, migrates legacy take and builds query args for admin', async () => {
    const { store } = await setupQuestsListStore({
      isAdmin: true,
      persistedView: {
        pageIndex: 2,
        take: 12,
        orderField: QuestOrderField.Title,
        orderDirection: SortOrder.Asc,
        titleContains: '  дракон  ',
        isDraft: true,
        authorId: ' author-7 '
      }
    });

    expect(store.draftView()).toEqual({
      pageIndex: 2,
      pageSize: 12,
      orderField: QuestOrderField.Title,
      orderDirection: SortOrder.Asc,
      titleContains: '  дракон  ',
      isDraft: true,
      authorId: 'author-7'
    });
    expect(store.appliedView()).toEqual(store.draftView());
    expect(store.queryArgs()).toEqual({
      skip: 24,
      take: 12,
      orderBy: [
        {
          field: QuestOrderField.Title,
          direction: SortOrder.Asc
        }
      ],
      filter: {
        titleContains: 'дракон',
        isDraft: true,
        authorId: 'author-7'
      }
    });
  });

  it('sanitizes admin-only filters for non-admin apply flow and clears selected quest when applied view changes', async () => {
    const { store, apolloMock } = await setupQuestsListStore({
      isAdmin: false,
      queryResult$: of({ data: QUESTS_PAGE })
    });

    store.selectQuest('quest-1');
    store.setTitleFilter('  дракон  ');
    store.setDraftFilter(true);
    store.setAuthorFilter('author-7');

    await store.applyView();

    expect(apolloMock.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          args: {
            skip: 0,
            take: 6,
            orderBy: [
              {
                field: QuestOrderField.CreatedAt,
                direction: SortOrder.Desc
              }
            ],
            filter: {
              titleContains: 'дракон'
            }
          }
        },
        fetchPolicy: 'network-only'
      })
    );
    expect(store.appliedView()).toEqual({
      pageIndex: 0,
      pageSize: 6,
      orderField: QuestOrderField.CreatedAt,
      orderDirection: SortOrder.Desc,
      titleContains: '  дракон  ',
      isDraft: null,
      authorId: null
    });
    expect(store.effectiveDraftView()).toEqual(store.effectiveAppliedView());
    expect(store.isDirty()).toBe(false);
    expect(store.selectedQuestId()).toBeNull();
    expect(JSON.parse(localStorage.getItem('qa.view.quests') ?? 'null')).toEqual(
      store.appliedView()
    );
  });

  it('keeps selected quest on apply when applied view does not change', async () => {
    const { store } = await setupQuestsListStore({
      isAdmin: true,
      queryResult$: of({ data: QUESTS_PAGE })
    });

    store.selectQuest('quest-1');

    await store.applyView();

    expect(store.selectedQuestId()).toBe('quest-1');
  });

  it('persists pagination changes and clears selected quest on page navigation', async () => {
    const { store, apolloMock } = await setupQuestsListStore({
      isAdmin: true,
      queryResult$: of({ data: QUESTS_PAGE })
    });

    await store.load();
    store.selectQuest('quest-1');

    expect(store.canGoNextPage()).toBe(true);

    await store.goToNextPage();

    expect(apolloMock.query).toHaveBeenCalledTimes(2);
    expect(apolloMock.query).toHaveBeenLastCalledWith(
      expect.objectContaining({
        variables: {
          args: {
            skip: 6,
            take: 6,
            orderBy: [
              {
                field: QuestOrderField.CreatedAt,
                direction: SortOrder.Desc
              }
            ],
            filter: undefined
          }
        }
      })
    );
    expect(store.appliedView().pageIndex).toBe(1);
    expect(store.pageNumber()).toBe(2);
    expect(store.selectedQuestId()).toBeNull();
    expect(JSON.parse(localStorage.getItem('qa.view.quests') ?? 'null')).toEqual(
      store.appliedView()
    );
  });

  it('falls back to defaults for malformed persisted quests view and maps unknown load failures', async () => {
    const { store, apolloMock } = await setupQuestsListStore({
      rawPersistedView: '{not-json',
      queryResult$: throwError(() => ({ code: 'network-down' }))
    });

    expect(store.draftView()).toEqual({
      pageIndex: 0,
      pageSize: 6,
      orderField: QuestOrderField.CreatedAt,
      orderDirection: SortOrder.Desc,
      titleContains: '',
      isDraft: null,
      authorId: null
    });
    expect(store.appliedView()).toEqual(store.draftView());
    expect(store.view()).toEqual({
      ...store.draftView(),
      selectedQuestId: null
    });
    expect(store.isAdmin()).toBe(false);

    await store.load();

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.loadState()).toBe('error');
    expect(store.errorMessage()).toBe('Не удалось загрузить список квестов.');
    expect(store.hasError()).toBe(true);
    expect(store.isEmpty()).toBe(false);
    expect(store.totalCount()).toBe(0);
  });

  it('covers admin sorting, paging, reset and loading guards for the quests list', async () => {
    const pendingQuery$ = new Subject<unknown>();
    const { store, apolloMock } = await setupQuestsListStore({
      isAdmin: true,
      queryResult$: pendingQuery$
    });

    store.selectQuest('quest-1');
    store.setTitleFilter('  орбита  ');
    store.setDraftFilter(false);
    store.setAuthorFilter(' author-9 ');
    store.setSorting(QuestOrderField.Title, SortOrder.Asc);

    const applyPromise = store.applyView();

    expect(store.isLoading()).toBe(true);

    await store.refresh();
    await store.goToNextPage();
    await store.goToPreviousPage();
    await store.setPageIndex(0);

    expect(apolloMock.query).toHaveBeenCalledTimes(1);

    pendingQuery$.next({ data: QUESTS_PAGE });
    pendingQuery$.complete();
    await applyPromise;

    expect(store.appliedView()).toEqual({
      pageIndex: 0,
      pageSize: 6,
      orderField: QuestOrderField.Title,
      orderDirection: SortOrder.Asc,
      titleContains: '  орбита  ',
      isDraft: false,
      authorId: ' author-9 '
    });
    expect(store.queryArgs()).toEqual({
      skip: 0,
      take: 6,
      orderBy: [
        {
          field: QuestOrderField.Title,
          direction: SortOrder.Asc
        }
      ],
      filter: {
        titleContains: 'орбита',
        isDraft: false,
        authorId: ' author-9 '
      }
    });
    expect(store.selectedQuestId()).toBeNull();
    expect(store.pageNumber()).toBe(1);
    expect(store.canGoPreviousPage()).toBe(false);
    expect(store.canGoNextPage()).toBe(true);

    apolloMock.query.mockReturnValue(of({ data: QUESTS_PAGE }));

    await store.setPageSize(0);

    expect(store.appliedView().pageSize).toBe(1);
    expect(store.pageNumber()).toBe(1);

    await store.setPageIndex(2);

    expect(store.appliedView().pageIndex).toBe(2);
    expect(store.canGoPreviousPage()).toBe(true);

    await store.goToPreviousPage();

    expect(store.appliedView().pageIndex).toBe(1);
    expect(store.pageNumber()).toBe(2);

    await store.resetView();

    expect(store.appliedView()).toEqual({
      pageIndex: 0,
      pageSize: 6,
      orderField: QuestOrderField.CreatedAt,
      orderDirection: SortOrder.Desc,
      titleContains: '',
      isDraft: null,
      authorId: null
    });
    expect(store.draftView()).toEqual(store.appliedView());
    expect(JSON.parse(localStorage.getItem('qa.view.quests') ?? 'null')).toEqual(
      store.appliedView()
    );
  });

  it('maps missing quests pages to an explicit error message', async () => {
    const { store } = await setupQuestsListStore({
      isAdmin: true,
      queryResult$: of({
        data: {
          __typename: 'Query',
          questsPage: null
        }
      })
    });

    await store.load();

    expect(store.loadState()).toBe('error');
    expect(store.errorMessage()).toBe('Не удалось получить список квестов.');
  });
});
