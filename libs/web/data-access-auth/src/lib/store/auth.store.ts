import { computed, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';

import {
  LoginDocument,
  MeDocument,
  Role,
  type MeQuery,
} from '@quest-app/web-data-access-gql';
import {
  AuthLoginInput,
  AuthRole,
  AuthUser,
  clearAuthToken,
  clearAuthUser,
  getAuthToken,
  getAuthUser,
  setAuthToken,
  setAuthUser,
} from '@quest-app/web-util-auth';

type HydrationState = 'pending' | 'hydrating' | 'ready';
type LoginState = 'idle' | 'pending';

interface AuthStoreState {
  token: string | null;
  me: AuthUser | null;
  hydrationState: HydrationState;
  loginState: LoginState;
}

const initialToken = getAuthToken();
const initialMe = initialToken ? getAuthUser() : null;

const initialState: AuthStoreState = {
  token: initialToken,
  me: initialMe,
  hydrationState: initialToken ? 'pending' : 'ready',
  loginState: 'idle',
};

function toAuthRole(role: Role): AuthRole {
  return role === Role.Admin ? 'ADMIN' : 'USER';
}

function toAuthUser(me: MeQuery['me'] | null | undefined): AuthUser | null {
  if (!me) {
    return null;
  }

  return {
    id: me.id,
    email: me.email,
    userName: me.userName,
    role: toAuthRole(me.role),
  };
}

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    role: computed<AuthRole | null>(() => store.me()?.role ?? null),
    isAuthenticated: computed(() => store.me() !== null),
    isHydrating: computed(() => store.hydrationState() === 'hydrating'),
    isReady: computed(() => store.hydrationState() === 'ready'),
    isLoginPending: computed(() => store.loginState() === 'pending'),
    shouldBlockUi: computed(
      () => !!store.token() && store.hydrationState() !== 'ready',
    ),
  })),
  withMethods((store, apollo = inject(Apollo)) => {
    let hydrationPromise: Promise<void> | null = null;
    let hydratingForToken: string | null = null;

    const applyUser = (user: AuthUser | null): void => {
      if (user) {
        setAuthUser(user);
      } else {
        clearAuthUser();
      }

      patchState(store, { me: user });
    };

    const clearSession = (): void => {
      clearAuthToken();
      clearAuthUser();
      patchState(store, {
        token: null,
        me: null,
        hydrationState: 'ready',
        loginState: 'idle',
      });
    };

    const hydrate = async (): Promise<void> => {
      const tokenAtStart = store.token();

      if (!tokenAtStart) {
        clearAuthUser();
        patchState(store, { hydrationState: 'ready', me: null });
        return;
      }

      if (hydrationPromise && hydratingForToken === tokenAtStart) {
        return hydrationPromise;
      }

      patchState(store, { hydrationState: 'hydrating' });
      hydratingForToken = tokenAtStart;

      hydrationPromise = firstValueFrom(
        apollo.query({
          query: MeDocument,
          fetchPolicy: 'network-only',
        }),
      )
        .then((result) => {
          if (store.token() !== tokenAtStart) {
            return;
          }

          const user = toAuthUser(result.data?.me);

          if (!user) {
            clearSession();
            return;
          }

          applyUser(user);
          patchState(store, { hydrationState: 'ready' });
        })
        .catch(() => {
          if (store.token() !== tokenAtStart) {
            return;
          }

          clearSession();
        })
        .finally(() => {
          if (hydratingForToken === tokenAtStart) {
            hydrationPromise = null;
            hydratingForToken = null;
          }
        });

      return hydrationPromise;
    };

    const ensureHydrated = async (): Promise<void> => {
      if (!store.token()) {
        clearAuthUser();
        patchState(store, { hydrationState: 'ready', me: null });
        return;
      }

      if (store.hydrationState() === 'ready') {
        return;
      }

      return hydrate();
    };

    const login = async (input: AuthLoginInput): Promise<void> => {
      patchState(store, { loginState: 'pending' });

      try {
        const result = await firstValueFrom(
          apollo.mutate({
            mutation: LoginDocument,
            variables: { input },
            fetchPolicy: 'no-cache',
          }),
        );

        const token = result.data?.login.accessToken;

        if (!token) {
          throw new Error('Login mutation did not return accessToken.');
        }

        setAuthToken(token);
        clearAuthUser();
        patchState(store, {
          token,
          me: null,
          hydrationState: 'pending',
        });

        await hydrate();
      } finally {
        patchState(store, { loginState: 'idle' });
      }
    };

    return {
      setToken(token: string): void {
        setAuthToken(token);
        clearAuthUser();
        patchState(store, {
          token,
          me: null,
          hydrationState: 'pending',
        });
      },
      clearToken: clearSession,
      hydrate,
      ensureHydrated,
      login,
    };
  }),
);
