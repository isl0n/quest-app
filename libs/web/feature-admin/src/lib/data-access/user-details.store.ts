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
  UserDocument,
  type UserQuery,
  type UserQueryVariables
} from '@quest-app/web-data-access-gql';

import {
  isAdminNotFoundError,
  toAdminActionErrorMessage
} from '../util/admin-form-error.utils';

export type LoadState = 'idle' | 'loading' | 'ready' | 'not-found' | 'error';

export type AdminUserDetails = NonNullable<UserQuery['user']>;

export interface UserDetailsStoreState {
  userId: string | null;
  user: AdminUserDetails | null;
  loadState: LoadState;
  errorMessage: string | null;
}

const initialState: UserDetailsStoreState = {
  userId: null,
  user: null,
  loadState: 'idle',
  errorMessage: null
};

export const UserDetailsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    isIdle: computed(() => store.loadState() === 'idle'),
    isLoading: computed(() => store.loadState() === 'loading'),
    isReady: computed(() => store.loadState() === 'ready'),
    isNotFound: computed(() => store.loadState() === 'not-found'),
    hasError: computed(() => store.loadState() === 'error')
  })),
  withMethods((store, apollo = inject(Apollo)) => {
    let requestToken = 0;

    const load = async (userId: string): Promise<void> => {
      const normalizedUserId = userId.trim();

      if (!normalizedUserId) {
        requestToken += 1;
        patchState(store, {
          userId: null,
          user: null,
          loadState: 'error',
          errorMessage: 'Не удалось определить пользователя.'
        });
        return;
      }

      const currentRequestToken = ++requestToken;

      patchState(store, {
        userId: normalizedUserId,
        user: null,
        loadState: 'loading',
        errorMessage: null
      });

      try {
        const result = await firstValueFrom(
          apollo.query<UserQuery, UserQueryVariables>({
            query: UserDocument,
            variables: {
              id: normalizedUserId
            },
            fetchPolicy: 'network-only'
          })
        );

        if (currentRequestToken !== requestToken) {
          return;
        }

        const user = result.data?.user;

        if (!user) {
          patchState(store, {
            userId: normalizedUserId,
            user: null,
            loadState: 'not-found',
            errorMessage: null
          });
          return;
        }

        patchState(store, {
          userId: normalizedUserId,
          user,
          loadState: 'ready',
          errorMessage: null
        });
      } catch (error) {
        if (currentRequestToken !== requestToken) {
          return;
        }

        if (isAdminNotFoundError(error)) {
          patchState(store, {
            userId: normalizedUserId,
            user: null,
            loadState: 'not-found',
            errorMessage: null
          });
          return;
        }

        patchState(store, {
          userId: normalizedUserId,
          user: null,
          loadState: 'error',
          errorMessage: toAdminActionErrorMessage(
            error,
            'Не удалось загрузить карточку пользователя.'
          )
        });
      }
    };

    return {
      async load(userId: string): Promise<void> {
        await load(userId);
      },
      async reload(): Promise<void> {
        const userId = store.userId();

        if (!userId) {
          return;
        }

        await load(userId);
      },
      reset(): void {
        requestToken += 1;
        patchState(store, initialState);
      }
    };
  })
);
