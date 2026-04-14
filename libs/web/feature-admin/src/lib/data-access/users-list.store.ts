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
  Role,
  SortOrder,
  type UserListArgs,
  UserOrderField,
  UsersDocument,
  type UsersQuery
} from '@quest-app/web-data-access-gql';

export type LoadState = 'idle' | 'loading' | 'ready' | 'error';

export interface UsersListViewState {
  pageIndex: number;
  pageSize: number;
  orderField: UserOrderField;
  orderDirection: SortOrder;
  userNameContains: string;
  emailContains: string;
  role: Role | null;
}

export interface UsersListStoreState {
  items: UsersQuery['usersPage']['items'];
  totalCount: number;
  loadState: LoadState;
  errorMessage: string | null;
  draftView: UsersListViewState;
  appliedView: UsersListViewState;
  selectedUserId: string | null;
}

const USERS_VIEW_STORAGE_KEY = 'qa.view.users';
const USERS_PAGE_SIZE = 5;

const defaultViewState: UsersListViewState = {
  pageIndex: 0,
  pageSize: USERS_PAGE_SIZE,
  orderField: UserOrderField.UserName,
  orderDirection: SortOrder.Asc,
  userNameContains: '',
  emailContains: '',
  role: null
};

const persistedView = loadViewState();

const initialState: UsersListStoreState = {
  items: [],
  totalCount: 0,
  loadState: 'idle',
  errorMessage: null,
  draftView: { ...persistedView },
  appliedView: { ...persistedView },
  selectedUserId: null
};

function isUserOrderField(value: unknown): value is UserOrderField {
  return (
    value === UserOrderField.Email ||
    value === UserOrderField.Id ||
    value === UserOrderField.Role ||
    value === UserOrderField.UserName
  );
}

function isSortOrder(value: unknown): value is SortOrder {
  return value === SortOrder.Asc || value === SortOrder.Desc;
}

function isRole(value: unknown): value is Role {
  return value === Role.Admin || value === Role.User;
}

function normalizePageIndex(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.trunc(value));
}

function normalizePageSize(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return USERS_PAGE_SIZE;
  }

  return Math.max(1, Math.trunc(value));
}

function loadViewState(): UsersListViewState {
  try {
    const raw = globalThis.localStorage?.getItem(USERS_VIEW_STORAGE_KEY);

    if (!raw) {
      return defaultViewState;
    }

    const parsed = JSON.parse(raw) as Partial<UsersListViewState>;

    return {
      pageIndex: normalizePageIndex(parsed.pageIndex),
      pageSize: normalizePageSize(parsed.pageSize),
      orderField: isUserOrderField(parsed.orderField)
        ? parsed.orderField
        : defaultViewState.orderField,
      orderDirection: isSortOrder(parsed.orderDirection)
        ? parsed.orderDirection
        : defaultViewState.orderDirection,
      userNameContains:
        typeof parsed.userNameContains === 'string'
          ? parsed.userNameContains
          : defaultViewState.userNameContains,
      emailContains:
        typeof parsed.emailContains === 'string'
          ? parsed.emailContains
          : defaultViewState.emailContains,
      role: isRole(parsed.role) ? parsed.role : defaultViewState.role
    };
  } catch {
    return defaultViewState;
  }
}

function persistViewState(view: UsersListViewState): void {
  try {
    globalThis.localStorage?.setItem(USERS_VIEW_STORAGE_KEY, JSON.stringify(view));
  } catch {
    // ignore storage access errors
  }
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Не удалось загрузить список пользователей.';
}


function areViewsEqual(
  left: UsersListViewState,
  right: UsersListViewState
): boolean {
  return (
    left.pageIndex === right.pageIndex &&
    left.pageSize === right.pageSize &&
    left.orderField === right.orderField &&
    left.orderDirection === right.orderDirection &&
    left.userNameContains === right.userNameContains &&
    left.emailContains === right.emailContains &&
    left.role === right.role
  );
}

export const UsersListStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    view: computed(() => ({
      ...store.draftView(),
      selectedUserId: store.selectedUserId()
    })),
    isDirty: computed(
      () => !areViewsEqual(store.draftView(), store.appliedView())
    ),
    queryArgs: computed<UserListArgs>(() => {
      const view = store.appliedView();
      const userNameContains = view.userNameContains.trim();
      const emailContains = view.emailContains.trim();
      const filter: NonNullable<UserListArgs['filter']> = {};

      if (userNameContains) {
        filter.userNameContains = userNameContains;
      }

      if (emailContains) {
        filter.emailContains = emailContains;
      }

      if (view.role) {
        filter.role = view.role;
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
  })),
  withMethods((store, apollo = inject(Apollo)) => {
    const updateDraftView = (patch: Partial<UsersListViewState>): void => {
      patchState(store, {
        draftView: {
          ...store.draftView(),
          ...patch
        },
        selectedUserId: null
      });
    };

    const persistAppliedView = (appliedView: UsersListViewState): void => {
      persistViewState(appliedView);
      patchState(store, {
        appliedView: { ...appliedView }
      });
    };

    const syncViewState = (nextView: UsersListViewState): void => {
      persistViewState(nextView);
      patchState(store, {
        draftView: { ...nextView },
        appliedView: { ...nextView },
        selectedUserId: null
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
            query: UsersDocument,
            variables: {
              args: store.queryArgs()
            },
            fetchPolicy: 'network-only'
          })
        );

        const page = result.data?.usersPage;

        if (!page) {
          throw new Error('Не удалось получить список пользователей.');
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
      selectUser(userId: string | null): void {
        patchState(store, { selectedUserId: userId });
      },
      setUserNameFilter(userNameContains: string): void {
        updateDraftView({
          userNameContains,
          pageIndex: 0
        });
      },
      setEmailFilter(emailContains: string): void {
        updateDraftView({
          emailContains,
          pageIndex: 0
        });
      },
      setRoleFilter(role: Role | null): void {
        updateDraftView({
          role,
          pageIndex: 0
        });
      },
      setSorting(field: UserOrderField, direction: SortOrder): void {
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
        const currentView = store.appliedView();
        const nextView: UsersListViewState = {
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
        const nextAppliedView: UsersListViewState = {
          ...store.draftView()
        };

        persistAppliedView(nextAppliedView);
        await load();
      },
      async resetView(): Promise<void> {
        const nextView = { ...defaultViewState };

        patchState(store, {
          draftView: nextView,
          selectedUserId: null
        });
        persistAppliedView(nextView);
        await load();
      },
    };
  })
);
