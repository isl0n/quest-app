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
  type QuestResultArchiveListArgs,
  QuestResultArchiveOrderField,
  QuestResultArchivesDocument,
  type QuestResultArchivesQuery,
  SortOrder
} from '@quest-app/web-data-access-gql';

export type LoadState = 'idle' | 'loading' | 'ready' | 'error';

export interface ArchiveViewState {
  pageIndex: number;
  pageSize: number;
  orderField: QuestResultArchiveOrderField;
  orderDirection: SortOrder;
  userNameContains: string;
  questTitleContains: string;
  archivedByUserNameContains: string;
  reasonContains: string;
}

export interface ArchiveStoreState {
  items: QuestResultArchivesQuery['questResultArchivesPage']['items'];
  totalCount: number;
  loadState: LoadState;
  errorMessage: string | null;
  draftView: ArchiveViewState;
  appliedView: ArchiveViewState;
}

const ARCHIVE_VIEW_STORAGE_KEY = 'qa.view.archive';
const ARCHIVE_PAGE_SIZE = 5;

const defaultViewState: ArchiveViewState = {
  pageIndex: 0,
  pageSize: ARCHIVE_PAGE_SIZE,
  orderField: QuestResultArchiveOrderField.ArchivedAt,
  orderDirection: SortOrder.Desc,
  userNameContains: '',
  questTitleContains: '',
  archivedByUserNameContains: '',
  reasonContains: ''
};

const persistedView = loadViewState();

const initialState: ArchiveStoreState = {
  items: [],
  loadState: 'idle',
  errorMessage: null,
  draftView: { ...persistedView },
  appliedView: { ...persistedView },
  totalCount: 0
};

function isOrderField(value: unknown): value is QuestResultArchiveOrderField {
  return (
    value === QuestResultArchiveOrderField.ArchivedAt ||
    value === QuestResultArchiveOrderField.CompletedAt ||
    value === QuestResultArchiveOrderField.Id ||
    value === QuestResultArchiveOrderField.Score
  );
}

function isSortOrder(value: unknown): value is SortOrder {
  return value === SortOrder.Asc || value === SortOrder.Desc;
}

function normalizePageIndex(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.trunc(value));
}

function normalizePageSize(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return ARCHIVE_PAGE_SIZE;
  }

  return Math.max(1, Math.trunc(value));
}

function normalizeText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function getEffectiveView(view: ArchiveViewState): ArchiveViewState {
  return {
    pageIndex: normalizePageIndex(view.pageIndex),
    pageSize: normalizePageSize(view.pageSize),
    orderField: isOrderField(view.orderField)
      ? view.orderField
      : defaultViewState.orderField,
    orderDirection: isSortOrder(view.orderDirection)
      ? view.orderDirection
      : defaultViewState.orderDirection,
    userNameContains: normalizeText(view.userNameContains),
    questTitleContains: normalizeText(view.questTitleContains),
    archivedByUserNameContains: normalizeText(view.archivedByUserNameContains),
    reasonContains: normalizeText(view.reasonContains)
  };
}

function loadViewState(): ArchiveViewState {
  try {
    const raw = globalThis.localStorage?.getItem(ARCHIVE_VIEW_STORAGE_KEY);

    if (!raw) {
      return defaultViewState;
    }

    const parsed = JSON.parse(raw) as Partial<ArchiveViewState>;

    return getEffectiveView({
      pageIndex: parsed.pageIndex ?? defaultViewState.pageIndex,
      pageSize: parsed.pageSize ?? defaultViewState.pageSize,
      orderField: parsed.orderField ?? defaultViewState.orderField,
      orderDirection: parsed.orderDirection ?? defaultViewState.orderDirection,
      userNameContains:
        parsed.userNameContains ?? defaultViewState.userNameContains,
      questTitleContains:
        parsed.questTitleContains ?? defaultViewState.questTitleContains,
      archivedByUserNameContains:
        parsed.archivedByUserNameContains ??
        defaultViewState.archivedByUserNameContains,
      reasonContains:
        parsed.reasonContains ?? defaultViewState.reasonContains
    });
  } catch {
    return defaultViewState;
  }
}

function persistViewState(view: ArchiveViewState): void {
  try {
    globalThis.localStorage?.setItem(
      ARCHIVE_VIEW_STORAGE_KEY,
      JSON.stringify(getEffectiveView(view))
    );
  } catch {
    // ignore storage access errors
  }
}

function areViewsEqual(
  left: ArchiveViewState,
  right: ArchiveViewState
): boolean {
  return (
    left.pageIndex === right.pageIndex &&
    left.pageSize === right.pageSize &&
    left.orderField === right.orderField &&
    left.orderDirection === right.orderDirection &&
    left.userNameContains === right.userNameContains &&
    left.questTitleContains === right.questTitleContains &&
    left.archivedByUserNameContains === right.archivedByUserNameContains &&
    left.reasonContains === right.reasonContains
  );
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Не удалось загрузить архив результатов.';
}

export const ArchiveStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    view: computed(() => getEffectiveView(store.draftView())),
    effectiveAppliedView: computed(() => getEffectiveView(store.appliedView())),
    isDirty: computed(
      () => !areViewsEqual(store.draftView(), store.appliedView())
    ),
    queryArgs: computed<QuestResultArchiveListArgs>(() => {
      const view = getEffectiveView(store.appliedView());
      const userNameContains = view.userNameContains.trim();
      const questTitleContains = view.questTitleContains.trim();
      const archivedByUserNameContains =
        view.archivedByUserNameContains.trim();
      const reasonContains = view.reasonContains.trim();
      const filter: NonNullable<QuestResultArchiveListArgs['filter']> = {};

      if (userNameContains) {
        filter.userNameContains = userNameContains;
      }

      if (questTitleContains) {
        filter.questTitleContains = questTitleContains;
      }

      if (archivedByUserNameContains) {
        filter.archivedByUserNameContains = archivedByUserNameContains;
      }

      if (reasonContains) {
        filter.reasonContains = reasonContains;
      }

      return {
        skip: view.pageIndex * view.pageSize,
        take: view.pageSize,
        orderBy: [
          {
            field: view.orderField,
            direction: view.orderDirection
          }
        ],
        filter: Object.keys(filter).length > 0 ? filter : undefined
      };
    }),
    isLoading: computed(() => store.loadState() === 'loading'),
    hasError: computed(() => store.loadState() === 'error'),
    isEmpty: computed(
      () => store.loadState() === 'ready' && store.totalCount() === 0
    ),
  })),
  withMethods((store, apollo = inject(Apollo)) => {
    const updateDraftView = (patch: Partial<ArchiveViewState>): void => {
      patchState(store, {
        draftView: getEffectiveView({
          ...store.draftView(),
          ...patch
        })
      });
    };

    const persistAppliedView = (appliedView: ArchiveViewState): void => {
      const effectiveView = getEffectiveView(appliedView);

      persistViewState(effectiveView);
      patchState(store, {
        appliedView: { ...effectiveView }
      });
    };

    const syncViewState = (nextView: ArchiveViewState): void => {
      const effectiveView = getEffectiveView(nextView);

      persistViewState(effectiveView);
      patchState(store, {
        draftView: { ...effectiveView },
        appliedView: { ...effectiveView }
      });
    };

    const load = async (): Promise<void> => {
      patchState(store, {
        loadState: 'loading',
        errorMessage: null
      });

      try {
        const result = await firstValueFrom(
          apollo.query({
            query: QuestResultArchivesDocument,
            variables: {
              args: store.queryArgs()
            },
            fetchPolicy: 'network-only'
          })
        );

        const page = result.data?.questResultArchivesPage;

        if (!page) {
          throw new Error('Не удалось получить архив результатов.');
        }

        patchState(store, {
          items: page.items,
          totalCount: page.totalCount,
          loadState: 'ready',
          errorMessage: null
        });
      } catch (error) {
        patchState(store, {
          items: [],
          totalCount: 0,
          loadState: 'error',
          errorMessage: toErrorMessage(error)
        });
      }
    };

    return {
      load,
      refresh: load,
      setUserNameFilter(userNameContains: string): void {
        updateDraftView({
          userNameContains,
          pageIndex: 0
        });
      },
      setQuestTitleFilter(questTitleContains: string): void {
        updateDraftView({
          questTitleContains,
          pageIndex: 0
        });
      },
      setArchivedByUserNameFilter(archivedByUserNameContains: string): void {
        updateDraftView({
          archivedByUserNameContains,
          pageIndex: 0
        });
      },
      setReasonFilter(reasonContains: string): void {
        updateDraftView({
          reasonContains,
          pageIndex: 0
        });
      },
      setSorting(
        field: QuestResultArchiveOrderField,
        direction: SortOrder
      ): void {
        updateDraftView({
          orderField: field,
          orderDirection: direction,
          pageIndex: 0
        });
      },
      async setPageIndex(pageIndex: number): Promise<void> {
        const currentView = getEffectiveView(store.appliedView());
        const nextPageIndex = normalizePageIndex(pageIndex);

        if (nextPageIndex === currentView.pageIndex) {
          return;
        }

        syncViewState({
          ...currentView,
          pageIndex: nextPageIndex
        });
        await load();
      },
      async setPageSize(pageSize: number): Promise<void> {
        const currentView = getEffectiveView(store.appliedView());
        const nextView: ArchiveViewState = {
          ...currentView,
          pageSize: normalizePageSize(pageSize),
          pageIndex: 0
        };

        if (
          nextView.pageSize === currentView.pageSize &&
          nextView.pageIndex === currentView.pageIndex
        ) {
          return;
        }

        syncViewState(nextView);
        await load();
      },
      async applyView(): Promise<void> {
        const nextAppliedView = getEffectiveView(store.draftView());

        persistAppliedView(nextAppliedView);
        await load();
      },
      async resetView(): Promise<void> {
        const nextView = { ...defaultViewState };

        patchState(store, {
          draftView: nextView
        });
        persistAppliedView(nextView);
        await load();
      }
    };
  })
);
