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
  QuestResultOrderField,
  type QuestResultListArgs,
  SortOrder
} from '@quest-app/web-data-access-gql';

import { toAdminActionErrorMessage } from '../util/admin-form-error.utils';

export type LoadState = 'idle' | 'loading' | 'ready' | 'error';

export interface UserActiveResultItem {
  id: string;
  completedAt: string;
  score: number;
  questId: string;
  quest: {
    title: string;
  };
}

interface UserActiveResultsPageQuery {
  questResultsPage: {
    items: UserActiveResultItem[];
    totalCount: number;
  };
}

interface UserActiveResultsPageQueryVariables {
  args: QuestResultListArgs;
}

export interface UserResultsStoreState {
  userId: string | null;
  items: UserActiveResultItem[];
  totalCount: number;
  loadState: LoadState;
  errorMessage: string | null;
  pageIndex: number;
  pageSize: number;
}

const USER_RESULTS_PAGE_QUERY = gql`
  query UserActiveResultsPage($args: QuestResultListArgs!) {
    questResultsPage(args: $args) {
      items {
        id
        completedAt
        score
        questId
        quest {
          title
        }
      }
      totalCount
    }
  }
`;

const USER_RESULTS_PAGE_SIZE = 5;

const initialState: UserResultsStoreState = {
  userId: null,
  items: [],
  totalCount: 0,
  loadState: 'idle',
  errorMessage: null,
  pageIndex: 0,
  pageSize: USER_RESULTS_PAGE_SIZE
};

function normalizePageSize(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return USER_RESULTS_PAGE_SIZE;
  }

  return Math.max(1, Math.trunc(value));
}

function normalizePageIndex(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.trunc(value));
}

export const UserResultsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    queryArgs: computed<QuestResultListArgs | null>(() => {
      const userId = store.userId();

      if (!userId) {
        return null;
      }

      return {
        skip: store.pageIndex() * store.pageSize(),
        take: store.pageSize(),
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
          userId
        }
      };
    }),
    isIdle: computed(() => store.loadState() === 'idle'),
    isLoading: computed(() => store.loadState() === 'loading'),
    isReady: computed(() => store.loadState() === 'ready'),
    hasError: computed(() => store.loadState() === 'error'),
    hasResults: computed(
      () => store.loadState() === 'ready' && store.totalCount() > 0
    ),
    isEmpty: computed(
      () => store.loadState() === 'ready' && store.totalCount() === 0
    ),
    pageNumber: computed(() => store.pageIndex() + 1),
    canGoPreviousPage: computed(() => store.pageIndex() > 0),
    canGoNextPage: computed(() => {
      if (store.loadState() !== 'ready') {
        return false;
      }

      return (store.pageIndex() + 1) * store.pageSize() < store.totalCount();
    })
  })),
  withMethods((store, apollo = inject(Apollo)) => {
    let requestToken = 0;

    const runLoad = async (): Promise<void> => {
      const userId = store.userId();
      const args = store.queryArgs();

      if (!userId || !args) {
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
          apollo.query<
            UserActiveResultsPageQuery,
            UserActiveResultsPageQueryVariables
          >({
            query: USER_RESULTS_PAGE_QUERY,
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
          throw new Error('Не удалось получить результаты пользователя.');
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
          errorMessage: toAdminActionErrorMessage(
            error,
            'Не удалось загрузить активные результаты пользователя.'
          )
        });
      }
    };

    return {
      async load(userId: string): Promise<void> {
        const normalizedUserId = userId.trim();

        if (!normalizedUserId) {
          requestToken += 1;
          patchState(store, initialState);
          return;
        }

        patchState(store, {
          userId: normalizedUserId,
          items: [],
          totalCount: 0,
          loadState: 'idle',
          errorMessage: null,
          pageIndex: 0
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
      async setPageIndex(pageIndex: number): Promise<void> {
        const nextPageIndex = normalizePageIndex(pageIndex);

        if (nextPageIndex === store.pageIndex()) {
          return;
        }

        patchState(store, {
          pageIndex: nextPageIndex
        });

        await runLoad();
      },
      async setPageSize(pageSize: number): Promise<void> {
        const nextPageSize = normalizePageSize(pageSize);

        if (nextPageSize === store.pageSize() && store.pageIndex() === 0) {
          return;
        }

        patchState(store, {
          pageSize: nextPageSize,
          pageIndex: 0
        });

        await runLoad();
      },
      async goToPreviousPage(): Promise<void> {
        if (store.pageIndex() === 0 || store.isLoading()) {
          return;
        }

        patchState(store, {
          pageIndex: Math.max(0, store.pageIndex() - 1)
        });

        await runLoad();
      },
      async goToNextPage(): Promise<void> {
        if (store.isLoading()) {
          return;
        }

        if ((store.pageIndex() + 1) * store.pageSize() >= store.totalCount()) {
          return;
        }

        patchState(store, {
          pageIndex: store.pageIndex() + 1
        });

        await runLoad();
      }
    };
  })
);
