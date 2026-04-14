import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState
} from '@ngrx/signals';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';

import {
  type MyQuestTotalResultsArgs,
  MyQuestTotalResultsDocument,
  type MyQuestTotalResultsQuery,
  SortOrder
} from '@quest-app/web-data-access-gql';

export type LoadState = 'idle' | 'loading' | 'ready' | 'error';

type ProfileResultItem =
  MyQuestTotalResultsQuery['myQuestTotalResults'][number];

export type ProfileResultsSortField = 'completedAt' | 'questTitle';

export interface ProfileResultsViewState {
  take: number;
  questId: string | null;
  sortField: ProfileResultsSortField;
  sortDirection: SortOrder;
}

export interface QuestOption {
  id: string;
  title: string;
}

export interface ProfileResultsStoreState {
  items: MyQuestTotalResultsQuery['myQuestTotalResults'];
  questOptions: QuestOption[];
  loadState: LoadState;
  errorMessage: string | null;
  draftView: ProfileResultsViewState;
  appliedView: ProfileResultsViewState;
}

const PROFILE_RESULTS_STORAGE_KEY = 'qa.view.profileResults';
const PROFILE_RESULTS_PAGE_SIZE = 10;

const defaultViewState: ProfileResultsViewState = {
  take: PROFILE_RESULTS_PAGE_SIZE,
  questId: null,
  sortField: 'completedAt',
  sortDirection: SortOrder.Desc
};

const persistedView = loadViewState();

const initialState: ProfileResultsStoreState = {
  items: [],
  questOptions: [],
  loadState: 'idle',
  errorMessage: null,
  draftView: { ...persistedView },
  appliedView: { ...persistedView }
};

function normalizeTake(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return PROFILE_RESULTS_PAGE_SIZE;
  }

  return Math.max(PROFILE_RESULTS_PAGE_SIZE, Math.trunc(value));
}

function normalizeNullableString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
}

function normalizeSortField(value: unknown): ProfileResultsSortField {
  return value === 'questTitle' ? 'questTitle' : 'completedAt';
}

function normalizeSortDirection(value: unknown): SortOrder {
  return value === SortOrder.Asc ? SortOrder.Asc : SortOrder.Desc;
}

function getEffectiveView(
  view: ProfileResultsViewState
): ProfileResultsViewState {
  return {
    take: normalizeTake(view.take),
    questId: normalizeNullableString(view.questId),
    sortField: normalizeSortField(view.sortField),
    sortDirection: normalizeSortDirection(view.sortDirection)
  };
}

function areViewsEqual(
  left: ProfileResultsViewState,
  right: ProfileResultsViewState
): boolean {
  return (
    left.take === right.take &&
    left.questId === right.questId &&
    left.sortField === right.sortField &&
    left.sortDirection === right.sortDirection
  );
}

function loadViewState(): ProfileResultsViewState {
  try {
    const raw = globalThis.localStorage?.getItem(PROFILE_RESULTS_STORAGE_KEY);

    if (!raw) {
      return defaultViewState;
    }

    const parsed = JSON.parse(raw) as Partial<ProfileResultsViewState>;

    return getEffectiveView({
      take: parsed.take ?? defaultViewState.take,
      questId: parsed.questId ?? defaultViewState.questId,
      sortField: parsed.sortField ?? defaultViewState.sortField,
      sortDirection: parsed.sortDirection ?? defaultViewState.sortDirection
    });
  } catch {
    return defaultViewState;
  }
}

function persistViewState(view: ProfileResultsViewState): void {
  try {
    globalThis.localStorage?.setItem(
      PROFILE_RESULTS_STORAGE_KEY,
      JSON.stringify(getEffectiveView(view))
    );
  } catch {
    // ignore storage access errors
  }
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Не удалось загрузить результаты профиля.';
}

function toQueryArgs(view: ProfileResultsViewState): MyQuestTotalResultsArgs {
  const effectiveView = getEffectiveView(view);

  return {
    take: effectiveView.take,
    questId: effectiveView.questId ?? undefined
  };
}

function toCompletedAtTimestamp(value: unknown): number {
  const timestamp = new Date(value as string | number | Date).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function compareTitles(left: string, right: string): number {
  return left.localeCompare(right, 'ru', {
    sensitivity: 'base'
  });
}

function sortResults(
  items: ReadonlyArray<ProfileResultItem>,
  view: ProfileResultsViewState
): ProfileResultItem[] {
  return [...items].sort((left, right) => {
    if (view.sortField === 'questTitle') {
      const titleDelta = compareTitles(left.quest.title, right.quest.title);

      if (titleDelta !== 0) {
        return view.sortDirection === SortOrder.Asc ? titleDelta : -titleDelta;
      }

      const timestampDelta =
        toCompletedAtTimestamp(right.completedAt) -
        toCompletedAtTimestamp(left.completedAt);

      if (timestampDelta !== 0) {
        return timestampDelta;
      }

      return right.id.localeCompare(left.id);
    }

    const timestampDelta =
      toCompletedAtTimestamp(left.completedAt) -
      toCompletedAtTimestamp(right.completedAt);

    if (timestampDelta !== 0) {
      return view.sortDirection === SortOrder.Asc
        ? timestampDelta
        : -timestampDelta;
    }

    const titleDelta = compareTitles(left.quest.title, right.quest.title);

    if (titleDelta !== 0) {
      return titleDelta;
    }

    return right.id.localeCompare(left.id);
  });
}

function mapQuestOptions(items: ReadonlyArray<ProfileResultItem>): QuestOption[] {
  const options = new Map<string, string>();

  for (const item of items) {
    if (!options.has(item.questId)) {
      options.set(item.questId, item.quest.title);
    }
  }

  return Array.from(options, ([id, title]) => ({ id, title })).sort(
    (left, right) => compareTitles(left.title, right.title)
  );
}

function mergeQuestOptions(
  currentOptions: ReadonlyArray<QuestOption>,
  nextItems: ReadonlyArray<ProfileResultItem>
): QuestOption[] {
  const options = new Map<string, string>();

  for (const option of currentOptions) {
    options.set(option.id, option.title);
  }

  for (const option of mapQuestOptions(nextItems)) {
    options.set(option.id, option.title);
  }

  return Array.from(options, ([id, title]) => ({ id, title })).sort(
    (left, right) => compareTitles(left.title, right.title)
  );
}

export const ProfileResultsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    view: computed(() => getEffectiveView(store.draftView())),
    effectiveDraftView: computed(() => getEffectiveView(store.draftView())),
    effectiveAppliedView: computed(() => getEffectiveView(store.appliedView())),
    isDirty: computed(
      () =>
        !areViewsEqual(
          getEffectiveView(store.draftView()),
          getEffectiveView(store.appliedView())
        )
    ),
    queryArgs: computed<MyQuestTotalResultsArgs>(() =>
      toQueryArgs(store.appliedView())
    ),
    sortedItems: computed(() =>
      sortResults(store.items(), getEffectiveView(store.appliedView()))
    ),
    isIdle: computed(() => store.loadState() === 'idle'),
    isLoading: computed(() => store.loadState() === 'loading'),
    isReady: computed(() => store.loadState() === 'ready'),
    hasError: computed(() => store.loadState() === 'error'),
    isEmpty: computed(
      () => store.loadState() === 'ready' && store.items().length === 0
    ),
    canLoadMore: computed(
      () =>
        store.loadState() === 'ready' &&
        store.items().length === getEffectiveView(store.appliedView()).take
    ),
    selectedQuestId: computed(() => getEffectiveView(store.draftView()).questId),
    selectedQuestTitle: computed(() => {
      const selectedQuestId = getEffectiveView(store.appliedView()).questId;

      if (!selectedQuestId) {
        return null;
      }

      return (
        store.questOptions().find((option) => option.id === selectedQuestId)
          ?.title ??
        store.items().find((item) => item.questId === selectedQuestId)?.quest
          .title ??
        null
      );
    })
  })),
  withMethods((store, apollo = inject(Apollo)) => {
    let requestToken = 0;

    const updateDraftView = (patch: Partial<ProfileResultsViewState>): void => {
      patchState(store, {
        draftView: {
          ...store.draftView(),
          ...patch
        }
      });
    };

    const persistAppliedView = (appliedView: ProfileResultsViewState): void => {
      const nextAppliedView = getEffectiveView(appliedView);

      persistViewState(nextAppliedView);
      patchState(store, { appliedView: nextAppliedView });
    };

    const load = async (): Promise<void> => {
      const currentRequestToken = ++requestToken;

      patchState(store, {
        loadState: 'loading',
        errorMessage: null
      });

      try {
        const result = await firstValueFrom(
          apollo.query({
            query: MyQuestTotalResultsDocument,
            variables: {
              args: store.queryArgs()
            },
            fetchPolicy: 'network-only'
          })
        );

        if (currentRequestToken !== requestToken) {
          return;
        }

        const items = result.data?.myQuestTotalResults;

        if (!items) {
          throw new Error(
            'Не удалось получить результаты профиля.'
          );
        }

        patchState(store, {
          items,
          questOptions: mergeQuestOptions(store.questOptions(), items),
          loadState: 'ready',
          errorMessage: null
        });
      } catch (error) {
        if (currentRequestToken !== requestToken) {
          return;
        }

        patchState(store, {
          items: [],
          loadState: 'error',
          errorMessage: toErrorMessage(error)
        });
      }
    };

    return {
      load,
      reload: load,
      patchView(patch: Partial<ProfileResultsViewState>): void {
        updateDraftView(patch);
      },
      setQuestFilter(questId: string | null): void {
        updateDraftView({
          questId: normalizeNullableString(questId),
          take: PROFILE_RESULTS_PAGE_SIZE
        });
      },
      setSorting(
        sortField: ProfileResultsSortField,
        sortDirection: SortOrder
      ): void {
        updateDraftView({
          sortField: normalizeSortField(sortField),
          sortDirection: normalizeSortDirection(sortDirection)
        });
      },
      async applyView(): Promise<void> {
        persistAppliedView({
          ...store.draftView()
        });
        await load();
      },
      async showMore(): Promise<void> {
        const nextTake =
          getEffectiveView(store.appliedView()).take + PROFILE_RESULTS_PAGE_SIZE;

        updateDraftView({ take: nextTake });
        persistAppliedView({
          ...store.appliedView(),
          take: nextTake
        });
        await load();
      },
      async resetView(): Promise<void> {
        const nextDraftView = { ...defaultViewState };

        patchState(store, {
          draftView: nextDraftView
        });
        persistAppliedView(nextDraftView);
        await load();
      }
    };
  })
);
