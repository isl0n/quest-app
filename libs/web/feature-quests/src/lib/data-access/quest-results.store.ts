import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState
} from '@ngrx/signals';
import { gql } from '@apollo/client/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';

import {
  type QuestResultListArgs,
  QuestResultOrderField,
  SortOrder
} from '@quest-app/web-data-access-gql';
import { AuthSessionService } from '@quest-app/web-util-auth';

import { toGraphQlErrorMessage } from '../util/apollo-error.utils';

export type LoadState = 'idle' | 'loading' | 'ready' | 'error';

export interface QuestResultsPageItem {
  id: string;
  completedAt: string;
  score: number;
  user: {
    id: string;
    userName: string;
    email: string;
  };
}

interface QuestResultsPageQuery {
  questResultsPage: {
    items: QuestResultsPageItem[];
    totalCount: number;
  };
}

interface QuestResultsPageQueryVariables {
  args: QuestResultListArgs;
}

export interface QuestResultsViewState {
  pageIndex: number;
  pageSize: number;
  orderField: QuestResultOrderField;
  orderDirection: SortOrder;
}

export interface QuestResultsStoreState {
  questId: string | null;
  items: QuestResultsPageItem[];
  totalCount: number;
  loadState: LoadState;
  errorMessage: string | null;
  draftView: QuestResultsViewState;
  appliedView: QuestResultsViewState;
}

const QUEST_RESULTS_PAGE_QUERY = gql`
  query QuestCardResultsPage($args: QuestResultListArgs!) {
    questResultsPage(args: $args) {
      items {
        id
        completedAt
        score
        user {
          id
          userName
          email
        }
      }
      totalCount
    }
  }
`;

const DEFAULT_PAGE_SIZE = 5;

const defaultViewState: QuestResultsViewState = {
  pageIndex: 0,
  pageSize: DEFAULT_PAGE_SIZE,
  orderField: QuestResultOrderField.CompletedAt,
  orderDirection: SortOrder.Desc
};

const userViewState: QuestResultsViewState = {
  pageIndex: 0,
  pageSize: 1,
  orderField: QuestResultOrderField.CompletedAt,
  orderDirection: SortOrder.Desc
};

const initialState: QuestResultsStoreState = {
  questId: null,
  items: [],
  totalCount: 0,
  loadState: 'idle',
  errorMessage: null,
  draftView: { ...defaultViewState },
  appliedView: { ...defaultViewState }
};

function normalizePageSize(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_PAGE_SIZE;
  }

  return Math.max(1, Math.trunc(value));
}

function normalizePageIndex(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.trunc(value));
}

function areViewsEqual(
  left: QuestResultsViewState,
  right: QuestResultsViewState
): boolean {
  return (
    left.pageIndex === right.pageIndex &&
    left.pageSize === right.pageSize &&
    left.orderField === right.orderField &&
    left.orderDirection === right.orderDirection
  );
}

export const QuestResultsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store, authSession = inject(AuthSessionService)) => ({
    isAdmin: computed(() => authSession.isAdmin()),
    effectiveDraftView: computed<QuestResultsViewState>(() => {
      if (authSession.isAdmin()) {
        return store.draftView();
      }

      return userViewState;
    }),
    effectiveAppliedView: computed<QuestResultsViewState>(() => {
      if (authSession.isAdmin()) {
        return store.appliedView();
      }

      return userViewState;
    }),
    isDirty: computed(() => {
      if (!authSession.isAdmin()) {
        return false;
      }

      return !areViewsEqual(store.draftView(), store.appliedView());
    }),
    queryArgs: computed<QuestResultListArgs | null>(() => {
      const questId = store.questId();

      if (!questId) {
        return null;
      }

      const view = authSession.isAdmin()
        ? store.appliedView()
        : userViewState;

      return {
        filter: {
          questId
        },
        skip: authSession.isAdmin() ? view.pageIndex * view.pageSize : 0,
        take: view.pageSize,
        orderBy: [
          {
            field: view.orderField,
            direction: view.orderDirection
          }
        ]
      };
    }),
    isIdle: computed(() => store.loadState() === 'idle'),
    isLoading: computed(() => store.loadState() === 'loading'),
    isReady: computed(() => store.loadState() === 'ready'),
    hasError: computed(() => store.loadState() === 'error'),
    isEmpty: computed(
      () => store.loadState() === 'ready' && store.totalCount() === 0
    ),
    pageNumber: computed(() =>
      authSession.isAdmin() ? store.appliedView().pageIndex + 1 : 1
    ),
    canGoPreviousPage: computed(
      () => authSession.isAdmin() && store.appliedView().pageIndex > 0
    ),
    canGoNextPage: computed(() => {
      if (!authSession.isAdmin() || store.loadState() !== 'ready') {
        return false;
      }

      const view = store.appliedView();
      return (view.pageIndex + 1) * view.pageSize < store.totalCount();
    }),
    latestResult: computed(() => store.items()[0] ?? null)
  })),
  withMethods((store, apollo = inject(Apollo), authSession = inject(AuthSessionService)) => {
    let requestToken = 0;

    const updateDraftView = (patch: Partial<QuestResultsViewState>): void => {
      if (!authSession.isAdmin()) {
        return;
      }

      patchState(store, {
        draftView: {
          ...store.draftView(),
          ...patch
        }
      });
    };

    const syncViewState = (nextView: QuestResultsViewState): void => {
      patchState(store, {
        draftView: { ...nextView },
        appliedView: { ...nextView }
      });
    };

    const runLoad = async (): Promise<void> => {
      const questId = store.questId();
      const args = store.queryArgs();

      if (!questId || !args) {
        patchState(store, {
          items: [],
          totalCount: 0,
          loadState: 'idle',
          errorMessage: null
        });
        return;
      }

      const currentRequestToken = ++requestToken;

      patchState(store, {
        loadState: 'loading',
        errorMessage: null
      });

      try {
        const result = await firstValueFrom(
          apollo.query<QuestResultsPageQuery, QuestResultsPageQueryVariables>({
            query: QUEST_RESULTS_PAGE_QUERY,
            variables: {
              args
            },
            fetchPolicy: 'network-only'
          })
        );

        if (currentRequestToken !== requestToken) {
          return;
        }

        const page = result.data?.questResultsPage;

        if (!page) {
          throw new Error('Не удалось получить результаты квеста.');
        }

        patchState(store, {
          items: page.items,
          totalCount: page.totalCount,
          loadState: 'ready',
          errorMessage: null
        });
      } catch (error) {
        if (currentRequestToken !== requestToken) {
          return;
        }

        patchState(store, {
          items: [],
          totalCount: 0,
          loadState: 'error',
          errorMessage: toGraphQlErrorMessage(
            error,
            'Не удалось загрузить результаты квеста.'
          )
        });
      }
    };

    return {
      async load(questId: string): Promise<void> {
        const normalizedQuestId = questId.trim();

        if (!normalizedQuestId) {
          requestToken += 1;
          patchState(store, initialState);
          return;
        }

        patchState(store, {
          questId: normalizedQuestId,
          draftView: {
            ...defaultViewState
          },
          appliedView: {
            ...defaultViewState
          },
          items: [],
          totalCount: 0,
          loadState: 'idle',
          errorMessage: null
        });

        await runLoad();
      },
      async reload(): Promise<void> {
        await runLoad();
      },
      reset(): void {
        requestToken += 1;
        patchState(store, initialState);
      },
      setSorting(field: QuestResultOrderField, direction: SortOrder): void {
        updateDraftView({
          orderField: field,
          orderDirection: direction,
          pageIndex: 0
        });
      },
      async setPageIndex(pageIndex: number): Promise<void> {
        if (!authSession.isAdmin()) {
          return;
        }

        const currentView = store.appliedView();
        const nextPageIndex = normalizePageIndex(pageIndex);

        if (nextPageIndex === currentView.pageIndex) {
          return;
        }

        syncViewState({
          ...currentView,
          pageIndex: nextPageIndex
        });
        await runLoad();
      },
      async setPageSize(pageSize: number): Promise<void> {
        if (!authSession.isAdmin()) {
          return;
        }

        const currentView = store.appliedView();
        const nextView: QuestResultsViewState = {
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
        await runLoad();
      },
      async goToPreviousPage(): Promise<void> {
        if (!authSession.isAdmin() || store.appliedView().pageIndex === 0 || store.isLoading()) {
          return;
        }

        syncViewState({
          ...store.appliedView(),
          pageIndex: store.appliedView().pageIndex - 1
        });

        await runLoad();
      },
      async goToNextPage(): Promise<void> {
        if (!authSession.isAdmin() || store.isLoading()) {
          return;
        }

        const view = store.appliedView();

        if ((view.pageIndex + 1) * view.pageSize >= store.totalCount()) {
          return;
        }

        syncViewState({
          ...store.appliedView(),
          pageIndex: store.appliedView().pageIndex + 1
        });

        await runLoad();
      },
      async applyView(): Promise<void> {
        if (!authSession.isAdmin()) {
          return;
        }

        patchState(store, {
          appliedView: {
            ...store.draftView()
          }
        });

        await runLoad();
      },
      async resetView(): Promise<void> {
        if (!authSession.isAdmin()) {
          return;
        }

        patchState(store, {
          draftView: {
            ...defaultViewState
          },
          appliedView: {
            ...defaultViewState
          }
        });

        await runLoad();
      }
    };
  })
);
