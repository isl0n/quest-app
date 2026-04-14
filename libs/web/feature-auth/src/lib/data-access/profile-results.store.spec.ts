import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { of, ReplaySubject, throwError, type Observable } from 'rxjs';

import {
  SortOrder,
  type MyQuestTotalResultsArgs,
  type MyQuestTotalResultsQuery,
} from '@quest-app/web-data-access-gql';

import type {
  LoadState,
  ProfileResultsSortField,
  ProfileResultsViewState,
  QuestOption,
} from './profile-results.store';

const RESULT_ITEMS = [
  {
    __typename: 'QuestResult',
    id: 'result-1',
    completedAt: '2026-03-29T11:00:00.000Z',
    score: 16,
    questId: 'quest-b',
    quest: {
      __typename: 'Quest',
      title: 'Биология',
    },
  },
  {
    __typename: 'QuestResult',
    id: 'result-2',
    completedAt: '2026-03-29T12:00:00.000Z',
    score: 18,
    questId: 'quest-a',
    quest: {
      __typename: 'Quest',
      title: 'Алгебра',
    },
  },
  {
    __typename: 'QuestResult',
    id: 'result-3',
    completedAt: '2026-03-29T10:00:00.000Z',
    score: 14,
    questId: 'quest-a',
    quest: {
      __typename: 'Quest',
      title: 'Алгебра',
    },
  },
] satisfies MyQuestTotalResultsQuery['myQuestTotalResults'];

const PROFILE_RESULTS_QUERY: MyQuestTotalResultsQuery = {
  __typename: 'Query',
  myQuestTotalResults: RESULT_ITEMS,
};

interface ProfileResultsStoreUnderTest {
  items(): MyQuestTotalResultsQuery['myQuestTotalResults'];
  questOptions(): QuestOption[];
  loadState(): LoadState;
  errorMessage(): string | null;
  draftView(): ProfileResultsViewState;
  appliedView(): ProfileResultsViewState;
  effectiveDraftView(): ProfileResultsViewState;
  effectiveAppliedView(): ProfileResultsViewState;
  isDirty(): boolean;
  queryArgs(): MyQuestTotalResultsArgs;
  sortedItems(): MyQuestTotalResultsQuery['myQuestTotalResults'];
  canLoadMore(): boolean;
  selectedQuestId(): string | null;
  selectedQuestTitle(): string | null;
  load(): Promise<void>;
  patchView(patch: Partial<ProfileResultsViewState>): void;
  setQuestFilter(questId: string | null): void;
  setSorting(
    sortField: ProfileResultsSortField,
    sortDirection: SortOrder,
  ): void;
  applyView(): Promise<void>;
  showMore(): Promise<void>;
  resetView(): Promise<void>;
}

async function setupProfileResultsStore(options?: {
  persistedView?: unknown;
  rawPersistedView?: string;
  queryResults?: Array<Observable<unknown>>;
}) {
  TestBed.resetTestingModule();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.resetModules();

  if (options?.rawPersistedView !== undefined) {
    localStorage.setItem('qa.view.profileResults', options.rawPersistedView);
  } else if (options && 'persistedView' in options) {
    localStorage.setItem(
      'qa.view.profileResults',
      JSON.stringify(options.persistedView),
    );
  }

  const apolloMock = {
    query: vi.fn(),
  };

  for (const result of options?.queryResults ?? []) {
    apolloMock.query.mockReturnValueOnce(result);
  }

  TestBed.configureTestingModule({
    providers: [{ provide: Apollo, useValue: apolloMock }],
  });

  const { ProfileResultsStore } = await import('./profile-results.store');

  return {
    store: TestBed.inject(
      ProfileResultsStore,
    ) as unknown as ProfileResultsStoreUnderTest,
    apolloMock,
  };
}

describe('ProfileResultsStore', () => {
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

  it('restores persisted profile view state and builds normalized query args', async () => {
    const { store } = await setupProfileResultsStore({
      persistedView: {
        take: 25,
        questId: '  quest-a  ',
        sortField: 'questTitle',
        sortDirection: SortOrder.Asc,
      },
    });

    expect(store.draftView()).toEqual({
      take: 25,
      questId: 'quest-a',
      sortField: 'questTitle',
      sortDirection: SortOrder.Asc,
    });
    expect(store.appliedView()).toEqual(store.draftView());
    expect(store.effectiveDraftView()).toEqual(store.effectiveAppliedView());
    expect(store.queryArgs()).toEqual({
      take: 25,
      questId: 'quest-a',
    });
  });

  it('normalizes invalid persisted profile view state back to safe defaults', async () => {
    const { store } = await setupProfileResultsStore({
      persistedView: {
        take: 'oops',
        questId: '   ',
        sortField: 'score',
        sortDirection: 'SIDEWAYS',
      },
    });

    expect(store.draftView()).toEqual({
      take: 10,
      questId: null,
      sortField: 'completedAt',
      sortDirection: SortOrder.Desc,
    });
    expect(store.appliedView()).toEqual(store.draftView());
  });

  it('falls back to defaults when persisted profile state contains malformed JSON', async () => {
    const { store } = await setupProfileResultsStore({
      rawPersistedView: '{invalid-json',
    });

    expect(store.draftView()).toEqual({
      take: 10,
      questId: null,
      sortField: 'completedAt',
      sortDirection: SortOrder.Desc,
    });
    expect(store.effectiveDraftView()).toEqual(store.draftView());
    expect(store.isDirty()).toBe(false);
  });

  it('applies local quest filter and sorting, then exposes sorted items and selected quest title', async () => {
    const { store, apolloMock } = await setupProfileResultsStore({
      queryResults: [of({ data: PROFILE_RESULTS_QUERY })],
    });

    store.setQuestFilter('  quest-a  ');
    store.setSorting('questTitle', SortOrder.Asc);

    expect(store.isDirty()).toBe(true);
    expect(store.selectedQuestId()).toBe('quest-a');

    await store.applyView();

    expect(apolloMock.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          args: {
            take: 10,
            questId: 'quest-a',
          },
        },
        fetchPolicy: 'network-only',
      }),
    );
    expect(store.loadState()).toBe('ready');
    expect(store.errorMessage()).toBeNull();
    expect(store.questOptions()).toEqual([
      { id: 'quest-a', title: 'Алгебра' },
      { id: 'quest-b', title: 'Биология' },
    ]);
    expect(store.selectedQuestTitle()).toBe('Алгебра');
    expect(store.sortedItems().map((item) => item.id)).toEqual([
      'result-2',
      'result-3',
      'result-1',
    ]);
    expect(JSON.parse(localStorage.getItem('qa.view.profileResults') ?? 'null')).toEqual(
      store.appliedView(),
    );
  });

  it('showMore increases take, persists the new view and reloads the profile feed', async () => {
    const { store, apolloMock } = await setupProfileResultsStore({
      queryResults: [
        of({ data: PROFILE_RESULTS_QUERY }),
        of({ data: PROFILE_RESULTS_QUERY }),
      ],
    });

    await store.load();
    await store.showMore();

    expect(apolloMock.query).toHaveBeenCalledTimes(2);
    expect(apolloMock.query).toHaveBeenLastCalledWith(
      expect.objectContaining({
        variables: {
          args: {
            take: 20,
          },
        },
      }),
    );
    expect(store.appliedView().take).toBe(20);
    expect(store.draftView().take).toBe(20);
    expect(JSON.parse(localStorage.getItem('qa.view.profileResults') ?? 'null')).toEqual(
      store.appliedView(),
    );
  });

  it('falls back to result items when the selected quest is absent from quest options', async () => {
    const { store } = await setupProfileResultsStore({
      queryResults: [of({ data: PROFILE_RESULTS_QUERY })],
    });

    store.setQuestFilter('quest-a');
    await store.applyView();

    expect(store.selectedQuestTitle()).toBe('Алгебра');
  });

  it('resets the view back to defaults, persists it and reloads the feed', async () => {
    const { store, apolloMock } = await setupProfileResultsStore({
      persistedView: {
        take: 25,
        questId: 'quest-a',
        sortField: 'questTitle',
        sortDirection: SortOrder.Asc,
      },
      queryResults: [of({ data: PROFILE_RESULTS_QUERY })],
    });

    await store.resetView();

    expect(apolloMock.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          args: {
            take: 10,
            questId: undefined,
          },
        },
      }),
    );
    expect(store.draftView()).toEqual({
      take: 10,
      questId: null,
      sortField: 'completedAt',
      sortDirection: SortOrder.Desc,
    });
    expect(store.appliedView()).toEqual(store.draftView());
    expect(JSON.parse(localStorage.getItem('qa.view.profileResults') ?? 'null')).toEqual(
      store.appliedView(),
    );
  });

  it('normalizes patched draft values and persists only the effective applied view', async () => {
    const { store, apolloMock } = await setupProfileResultsStore({
      queryResults: [of({ data: PROFILE_RESULTS_QUERY })],
    });

    store.patchView({
      take: Number.NaN,
      questId: '   ',
      sortField: 'unexpected' as ProfileResultsSortField,
      sortDirection: 'SIDEWAYS' as SortOrder,
    });

    expect(store.effectiveDraftView()).toEqual({
      take: 10,
      questId: null,
      sortField: 'completedAt',
      sortDirection: SortOrder.Desc,
    });
    expect(store.isDirty()).toBe(false);

    store.setQuestFilter('  quest-b  ');
    store.setSorting('unexpected' as ProfileResultsSortField, 'SIDEWAYS' as SortOrder);

    expect(store.effectiveDraftView()).toEqual({
      take: 10,
      questId: 'quest-b',
      sortField: 'completedAt',
      sortDirection: SortOrder.Desc,
    });
    expect(store.isDirty()).toBe(true);

    await store.applyView();

    expect(apolloMock.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          args: {
            take: 10,
            questId: 'quest-b',
          },
        },
      }),
    );
    expect(JSON.parse(localStorage.getItem('qa.view.profileResults') ?? 'null')).toEqual({
      take: 10,
      questId: 'quest-b',
      sortField: 'completedAt',
      sortDirection: SortOrder.Desc,
    });
  });

  it('merges new quest options with the already known profile filters across reloads', async () => {
    const { store } = await setupProfileResultsStore({
      queryResults: [
        of({
          data: {
            __typename: 'Query',
            myQuestTotalResults: [RESULT_ITEMS[0]],
          },
        }),
        of({
          data: {
            __typename: 'Query',
            myQuestTotalResults: [RESULT_ITEMS[1]],
          },
        }),
      ],
    });

    await store.load();
    await store.showMore();

    expect(store.questOptions()).toEqual([
      { id: 'quest-a', title: 'Алгебра' },
      { id: 'quest-b', title: 'Биология' },
    ]);
  });

  it('maps missing payload into the profile error state', async () => {
    const { store } = await setupProfileResultsStore({
      queryResults: [of({ data: { myQuestTotalResults: null } })],
    });

    await store.load();

    expect(store.loadState()).toBe('error');
    expect(store.items()).toEqual([]);
    expect(store.errorMessage()).toBe('Не удалось получить результаты профиля.');
  });

  it('ignores stale responses from an older request token', async () => {
    const staleResult$ = new ReplaySubject<{
      data: MyQuestTotalResultsQuery;
    }>(1);
    const freshResult$ = new ReplaySubject<{
      data: MyQuestTotalResultsQuery;
    }>(1);
    const { store } = await setupProfileResultsStore({
      queryResults: [staleResult$, freshResult$],
    });

    const firstLoad = store.load();
    store.patchView({ take: 20 });
    const secondLoad = store.applyView();

    freshResult$.next({
      data: {
        __typename: 'Query',
        myQuestTotalResults: [RESULT_ITEMS[0]],
      },
    });
    freshResult$.complete();
    staleResult$.next({
      data: PROFILE_RESULTS_QUERY,
    });
    staleResult$.complete();

    await Promise.all([firstLoad, secondLoad]);

    expect(store.items()).toEqual([RESULT_ITEMS[0]]);
    expect(store.appliedView().take).toBe(20);
    expect(store.loadState()).toBe('ready');
  });

  it('maps query failures into the profile error state', async () => {
    const { store } = await setupProfileResultsStore({
      queryResults: [
        throwError(() => new Error('Лента профиля временно недоступна')),
      ],
    });

    await store.load();

    expect(store.items()).toEqual([]);
    expect(store.loadState()).toBe('error');
    expect(store.errorMessage()).toBe('Лента профиля временно недоступна');
  });

  it('falls back to the default profile error message for non-Error failures', async () => {
    const { store } = await setupProfileResultsStore({
      queryResults: [
        throwError(() => 'plain profile failure'),
      ],
    });

    await store.load();

    expect(store.items()).toEqual([]);
    expect(store.loadState()).toBe('error');
    expect(store.errorMessage()).toBe('Не удалось загрузить результаты профиля.');
  });
});
