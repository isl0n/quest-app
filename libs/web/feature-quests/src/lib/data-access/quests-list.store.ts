import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState
} from '@ngrx/signals';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';

import {
  type QuestListArgs,
  QuestOrderField,
  QuestsDocument,
  type QuestsQuery,
  SortOrder
} from '@quest-app/web-data-access-gql';
import { AuthSessionService } from '@quest-app/web-util-auth';

export type LoadState = 'idle' | 'loading' | 'ready' | 'error';

export interface QuestsListViewState {
  pageIndex: number;
  pageSize: number;
  orderField: QuestOrderField;
  orderDirection: SortOrder;
  titleContains: string;
  isDraft: boolean | null;
  authorId: string | null;
}

export interface QuestsListStoreState {
  items: QuestsQuery['questsPage']['items'];
  totalCount: number;
  loadState: LoadState;
  errorMessage: string | null;
  draftView: QuestsListViewState;
  appliedView: QuestsListViewState;
  selectedQuestId: string | null;
}

const QUESTS_VIEW_STORAGE_KEY = 'qa.view.quests';
const QUESTS_PAGE_SIZE = 6;

const defaultViewState: QuestsListViewState = {
  pageIndex: 0,
  pageSize: QUESTS_PAGE_SIZE,
  orderField: QuestOrderField.CreatedAt,
  orderDirection: SortOrder.Desc,
  titleContains: '',
  isDraft: null,
  authorId: null
};

const initialState: QuestsListStoreState = {
  items: [],
  loadState: 'idle',
  errorMessage: null,
  draftView: { ...defaultViewState },
  appliedView: { ...defaultViewState },
  selectedQuestId: null,
  totalCount: 0
};

function isQuestOrderField(value: unknown): value is QuestOrderField {
  return value === QuestOrderField.CreatedAt || value === QuestOrderField.Title;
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
    return QUESTS_PAGE_SIZE;
  }

  return Math.max(1, Math.trunc(value));
}

function normalizeNullableString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
}

function loadViewState(): QuestsListViewState {
  try {
    const raw = globalThis.localStorage?.getItem(QUESTS_VIEW_STORAGE_KEY);

    if (!raw) {
      return defaultViewState;
    }

    const parsed = JSON.parse(raw) as Partial<QuestsListViewState> & {
      take?: unknown;
    };

    return {
      pageIndex: normalizePageIndex(parsed.pageIndex),
      pageSize: normalizePageSize(parsed.pageSize ?? parsed.take),
      orderField: isQuestOrderField(parsed.orderField)
        ? parsed.orderField
        : defaultViewState.orderField,
      orderDirection: isSortOrder(parsed.orderDirection)
        ? parsed.orderDirection
        : defaultViewState.orderDirection,
      titleContains:
        typeof parsed.titleContains === 'string'
          ? parsed.titleContains
          : defaultViewState.titleContains,
      isDraft:
        typeof parsed.isDraft === 'boolean'
          ? parsed.isDraft
          : defaultViewState.isDraft,
      authorId: normalizeNullableString(parsed.authorId)
    };
  } catch {
    return defaultViewState;
  }
}

function persistViewState(view: QuestsListViewState): void {
  try {
    globalThis.localStorage?.setItem(
      QUESTS_VIEW_STORAGE_KEY,
      JSON.stringify(view)
    );
  } catch {
    // ignore storage access errors
  }
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Не удалось загрузить список квестов.';
}

function areViewsEqual(
  left: QuestsListViewState,
  right: QuestsListViewState
): boolean {
  return (
    left.pageIndex === right.pageIndex &&
    left.pageSize === right.pageSize &&
    left.orderField === right.orderField &&
    left.orderDirection === right.orderDirection &&
    left.titleContains === right.titleContains &&
    left.isDraft === right.isDraft &&
    left.authorId === right.authorId
  );
}

export const QuestsListStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store, authSession = inject(AuthSessionService)) => {
    const getEffectiveView = (
      view: QuestsListViewState
    ): QuestsListViewState => {
      if (authSession.isAdmin()) {
        return view;
      }

      return {
        ...view,
        isDraft: null,
        authorId: null
      };
    };

    return {
      isAdmin: computed(() => authSession.isAdmin()),
      view: computed(() => ({
        ...getEffectiveView(store.draftView()),
        selectedQuestId: store.selectedQuestId()
      })),
      effectiveDraftView: computed(() => getEffectiveView(store.draftView())),
      effectiveAppliedView: computed(() =>
        getEffectiveView(store.appliedView())
      ),
      isDirty: computed(() => {
        const draftView = getEffectiveView(store.draftView());
        const appliedView = getEffectiveView(store.appliedView());

        return !areViewsEqual(draftView, appliedView);
      }),
      queryArgs: computed<QuestListArgs>(() => {
        const view = getEffectiveView(store.appliedView());
        const titleContains = view.titleContains.trim();
        const filter: NonNullable<QuestListArgs['filter']> = {};

        if (titleContains) {
          filter.titleContains = titleContains;
        }

        if (view.isDraft !== null) {
          filter.isDraft = view.isDraft;
        }

        if (view.authorId) {
          filter.authorId = view.authorId;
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
      pageNumber: computed(() => store.appliedView().pageIndex + 1),
      isLoading: computed(() => store.loadState() === 'loading'),
      hasError: computed(() => store.loadState() === 'error'),
      isEmpty: computed(
        () => store.loadState() === 'ready' && store.totalCount() === 0
      ),
      canGoPreviousPage: computed(() => store.appliedView().pageIndex > 0),
      canGoNextPage: computed(() => {
        if (store.loadState() !== 'ready') {
          return false;
        }

        const view = store.appliedView();
        return (view.pageIndex + 1) * view.pageSize < store.totalCount();
      })
    };
  }),
  withMethods(
    (
      store,
      apollo = inject(Apollo),
      authSession = inject(AuthSessionService)
    ) => {
      const sanitizeViewForRole = (
        view: QuestsListViewState
      ): QuestsListViewState => {
        if (authSession.isAdmin()) {
          return view;
        }

        return {
          ...view,
          isDraft: null,
          authorId: null
        };
      };

      const updateDraftView = (patch: Partial<QuestsListViewState>): void => {
        patchState(store, {
          draftView: {
            ...store.draftView(),
            ...patch
          },
          selectedQuestId: null
        });
      };

      const persistAppliedView = (appliedView: QuestsListViewState): void => {
        const nextAppliedView = sanitizeViewForRole(appliedView);
        const shouldResetSelectedQuest = !areViewsEqual(
          store.appliedView(),
          nextAppliedView
        );

        persistViewState(nextAppliedView);
        patchState(store, {
          appliedView: { ...nextAppliedView },
          selectedQuestId: shouldResetSelectedQuest
            ? null
            : store.selectedQuestId()
        });
      };

      const syncViewState = (nextView: QuestsListViewState): void => {
        const sanitizedView = sanitizeViewForRole(nextView);

        persistViewState(sanitizedView);
        patchState(store, {
          draftView: { ...sanitizedView },
          appliedView: { ...sanitizedView },
          selectedQuestId: null
        });
      };

      const load = async (): Promise<void> => {
        if (store.isLoading()) {
          return;
        }

        patchState(store, {
          loadState: 'loading',
          errorMessage: null
        });

        try {
          const result = await firstValueFrom(
            apollo.query({
              query: QuestsDocument,
              variables: {
                args: store.queryArgs()
              },
              fetchPolicy: 'network-only'
            })
          );

          const page = result.data?.questsPage;

          if (!page) {
            throw new Error('Не удалось получить список квестов.');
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
        selectQuest(questId: string | null): void {
          patchState(store, { selectedQuestId: questId });
        },
        setTitleFilter(titleContains: string): void {
          updateDraftView({
            titleContains,
            pageIndex: 0
          });
        },
        setDraftFilter(isDraft: boolean | null): void {
          updateDraftView({
            isDraft,
            pageIndex: 0
          });
        },
        setAuthorFilter(authorId: string | null): void {
          updateDraftView({
            authorId,
            pageIndex: 0
          });
        },
        setSorting(field: QuestOrderField, direction: SortOrder): void {
          updateDraftView({
            orderField: field,
            orderDirection: direction,
            pageIndex: 0
          });
        },
        async goToPreviousPage(): Promise<void> {
          const currentView = store.appliedView();

          if (currentView.pageIndex === 0 || store.isLoading()) {
            return;
          }

          syncViewState({
            ...currentView,
            pageIndex: currentView.pageIndex - 1
          });
          await load();
        },
        async goToNextPage(): Promise<void> {
          const currentView = store.appliedView();

          if (!store.canGoNextPage() || store.isLoading()) {
            return;
          }

          syncViewState({
            ...currentView,
            pageIndex: currentView.pageIndex + 1
          });
          await load();
        },
        async setPageIndex(pageIndex: number): Promise<void> {
          const currentView = store.appliedView();
          const nextPageIndex = normalizePageIndex(pageIndex);

          if (currentView.pageIndex === nextPageIndex || store.isLoading()) {
            return;
          }

          syncViewState({
            ...currentView,
            pageIndex: nextPageIndex
          });
          await load();
        },

        async setPageSize(pageSize: number): Promise<void> {
          const currentView = store.appliedView();
          const nextView: QuestsListViewState = {
            ...currentView,
            pageSize: normalizePageSize(pageSize),
            pageIndex: 0
          };

          syncViewState(nextView);
          await load();
        },
        async applyView(): Promise<void> {
          const nextAppliedView: QuestsListViewState = {
            ...store.draftView()
          };

          persistAppliedView(nextAppliedView);
          await load();
        },
        async resetView(): Promise<void> {
          const nextView = { ...defaultViewState };

          patchState(store, {
            draftView: nextView,
            selectedQuestId: null
          });
          persistAppliedView(nextView);
          await load();
        }
      };
    }
  ),
  withHooks({
    onInit(store) {
      const persistedView = loadViewState();

      patchState(store, {
        draftView: { ...persistedView },
        appliedView: { ...persistedView },
        selectedQuestId: null
      });
    }
  })
);
