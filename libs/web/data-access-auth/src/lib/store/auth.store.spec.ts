import { TestBed } from '@angular/core/testing';
import { from, Observable, of, throwError } from 'rxjs';
import {
  clearAuthToken,
  clearAuthUser,
  setAuthToken,
  setAuthUser,
  type AuthLoginInput,
  type AuthUser,
} from '@quest-app/web-util-auth';

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;

  const promise = new Promise<T>((innerResolve, innerReject) => {
    resolve = innerResolve;
    reject = innerReject;
  });

  return { promise, resolve, reject };
}

const HYDRATED_USER: AuthUser = {
  id: 'user-1',
  email: 'user@example.com',
  userName: 'player-one',
  role: 'USER',
};

interface AuthStoreUnderTest {
  token(): string | null;
  me(): AuthUser | null;
  role(): 'ADMIN' | 'USER' | null;
  isAuthenticated(): boolean;
  isHydrating(): boolean;
  isReady(): boolean;
  isLoginPending(): boolean;
  shouldBlockUi(): boolean;
  setToken(token: string): void;
  clearToken(): void;
  hydrate(): Promise<void>;
  ensureHydrated(): Promise<void>;
  login(input: AuthLoginInput): Promise<void>;
}

async function setupAuthStore(options?: {
  token?: string | null;
  user?: AuthUser | null;
  queryResult$?: Observable<unknown>;
  mutateResult$?: Observable<unknown>;
}) {
  TestBed.resetTestingModule();
  localStorage.clear();
  vi.restoreAllMocks();

  if (options?.token) {
    setAuthToken(options.token);
  } else {
    clearAuthToken();
  }

  if (options?.user) {
    setAuthUser(options.user);
  } else {
    clearAuthUser();
  }

  vi.resetModules();

  const apolloMock = {
    query: vi.fn(),
    mutate: vi.fn(),
  };

  if (options?.queryResult$) {
    apolloMock.query.mockReturnValue(options.queryResult$);
  }

  if (options?.mutateResult$) {
    apolloMock.mutate.mockReturnValue(options.mutateResult$);
  }

  const { Apollo } = await import('apollo-angular');
  const { AuthStore } = await import('./auth.store');

  TestBed.configureTestingModule({
    providers: [{ provide: Apollo, useValue: apolloMock }],
  });

  return {
    store: TestBed.inject(AuthStore) as AuthStoreUnderTest,
    apolloMock,
  };
}

describe('AuthStore', () => {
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

  it('starts from persisted token and cached user while keeping hydration pending', async () => {
    const { store } = await setupAuthStore({
      token: 'persisted-token',
      user: HYDRATED_USER,
    });

    expect(store.token()).toBe('persisted-token');
    expect(store.me()).toEqual(HYDRATED_USER);
    expect(store.role()).toBe('USER');
    expect(store.isAuthenticated()).toBe(true);
    expect(store.isReady()).toBe(false);
    expect(store.shouldBlockUi()).toBe(true);
  });

  it('hydrates the current token only once for concurrent callers and persists the normalized user', async () => {
    const queryDeferred = createDeferred<{ data: { me: AuthUser } }>();
    const { store, apolloMock } = await setupAuthStore({
      token: 'persisted-token',
      queryResult$: from(queryDeferred.promise),
    });

    const firstHydrate = store.hydrate();
    const secondHydrate = store.hydrate();

    expect(store.isHydrating()).toBe(true);
    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(apolloMock.query).toHaveBeenCalledWith(
      expect.objectContaining({
        fetchPolicy: 'network-only',
      }),
    );

    queryDeferred.resolve({
      data: {
        me: HYDRATED_USER,
      },
    });

    await Promise.all([firstHydrate, secondHydrate]);

    expect(store.me()).toEqual(HYDRATED_USER);
    expect(store.role()).toBe('USER');
    expect(store.isReady()).toBe(true);
    expect(store.shouldBlockUi()).toBe(false);
    expect(localStorage.getItem('qa.me')).toBe(JSON.stringify(HYDRATED_USER));
  });

  it('clears the whole session when hydration fails', async () => {
    const { store, apolloMock } = await setupAuthStore({
      token: 'persisted-token',
      user: HYDRATED_USER,
      queryResult$: throwError(() => new Error('unauthorized')),
    });

    await store.hydrate();

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.token()).toBeNull();
    expect(store.me()).toBeNull();
    expect(store.isReady()).toBe(true);
    expect(store.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('qa.token')).toBeNull();
    expect(localStorage.getItem('qa.me')).toBeNull();
  });

  it('clears the whole session when hydration returns no current user', async () => {
    const { store, apolloMock } = await setupAuthStore({
      token: 'persisted-token',
      user: HYDRATED_USER,
      queryResult$: of({
        data: {
          me: null,
        },
      }),
    });

    await store.hydrate();

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.token()).toBeNull();
    expect(store.me()).toBeNull();
    expect(store.isReady()).toBe(true);
    expect(localStorage.getItem('qa.token')).toBeNull();
    expect(localStorage.getItem('qa.me')).toBeNull();
  });

  it('ignores stale hydration responses after the token changes mid-flight', async () => {
    const queryDeferred = createDeferred<{ data: { me: AuthUser } }>();
    const { store, apolloMock } = await setupAuthStore({
      token: 'persisted-token',
      user: HYDRATED_USER,
      queryResult$: from(queryDeferred.promise),
    });

    const hydration = store.hydrate();

    expect(store.isHydrating()).toBe(true);

    store.setToken('rotated-token');

    expect(store.token()).toBe('rotated-token');
    expect(store.me()).toBeNull();
    expect(store.isReady()).toBe(false);
    expect(store.shouldBlockUi()).toBe(true);
    expect(localStorage.getItem('qa.token')).toBe('rotated-token');
    expect(localStorage.getItem('qa.me')).toBeNull();

    queryDeferred.resolve({
      data: {
        me: HYDRATED_USER,
      },
    });

    await hydration;

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.token()).toBe('rotated-token');
    expect(store.me()).toBeNull();
    expect(store.isReady()).toBe(false);
    expect(store.shouldBlockUi()).toBe(true);
  });

  it('ensureHydrated skips Apollo when there is no token and normalizes the store to ready', async () => {
    const { store, apolloMock } = await setupAuthStore();

    await store.ensureHydrated();

    expect(apolloMock.query).not.toHaveBeenCalled();
    expect(store.token()).toBeNull();
    expect(store.me()).toBeNull();
    expect(store.isReady()).toBe(true);
    expect(store.shouldBlockUi()).toBe(false);
  });

  it('ensureHydrated reuses the same in-flight hydration for concurrent callers', async () => {
    const queryDeferred = createDeferred<{ data: { me: AuthUser } }>();
    const { store, apolloMock } = await setupAuthStore({
      token: 'persisted-token',
      queryResult$: from(queryDeferred.promise),
    });

    const firstEnsure = store.ensureHydrated();
    const secondEnsure = store.ensureHydrated();

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.isHydrating()).toBe(true);

    queryDeferred.resolve({
      data: {
        me: HYDRATED_USER,
      },
    });

    await Promise.all([firstEnsure, secondEnsure]);

    expect(store.me()).toEqual(HYDRATED_USER);
    expect(store.isReady()).toBe(true);
  });

  it('login stores the returned token, hydrates me and resets the pending flag', async () => {
    const input: AuthLoginInput = {
      email: 'user@example.com',
      password: 'secret',
    };
    const { store, apolloMock } = await setupAuthStore({
      mutateResult$: of({
        data: {
          login: {
            accessToken: 'jwt-token',
          },
        },
      }),
      queryResult$: of({
        data: {
          me: HYDRATED_USER,
        },
      }),
    });

    await store.login(input);

    expect(apolloMock.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { input },
        fetchPolicy: 'no-cache',
      }),
    );
    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.token()).toBe('jwt-token');
    expect(store.me()).toEqual(HYDRATED_USER);
    expect(store.isLoginPending()).toBe(false);
    expect(store.isReady()).toBe(true);
    expect(localStorage.getItem('qa.token')).toBe('jwt-token');
    expect(localStorage.getItem('qa.me')).toBe(JSON.stringify(HYDRATED_USER));
  });

  it('maps an admin me payload to the ADMIN auth role during login hydration', async () => {
    const input: AuthLoginInput = {
      email: 'admin@example.com',
      password: 'secret',
    };
    const { store } = await setupAuthStore({
      mutateResult$: of({
        data: {
          login: {
            accessToken: 'admin-token',
          },
        },
      }),
      queryResult$: of({
        data: {
          me: {
            ...HYDRATED_USER,
            role: 'ADMIN',
          },
        },
      }),
    });

    await store.login(input);

    expect(store.role()).toBe('ADMIN');
    expect(store.me()?.role).toBe('ADMIN');
    expect(store.isAuthenticated()).toBe(true);
  });

  it('does not re-query me when ensureHydrated runs after a successful hydration', async () => {
    const { store, apolloMock } = await setupAuthStore({
      token: 'persisted-token',
      queryResult$: of({
        data: {
          me: HYDRATED_USER,
        },
      }),
    });

    await store.hydrate();
    await store.ensureHydrated();

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.me()).toEqual(HYDRATED_USER);
    expect(store.isReady()).toBe(true);
  });

  it('setToken clears the cached user and moves the store back to pending hydration', async () => {
    const { store } = await setupAuthStore({
      token: 'persisted-token',
      user: HYDRATED_USER,
    });

    store.setToken('rotated-token');

    expect(store.token()).toBe('rotated-token');
    expect(store.me()).toBeNull();
    expect(store.role()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
    expect(store.isReady()).toBe(false);
    expect(store.shouldBlockUi()).toBe(true);
    expect(localStorage.getItem('qa.token')).toBe('rotated-token');
    expect(localStorage.getItem('qa.me')).toBeNull();
  });

  it('clearToken removes persisted auth state and unlocks the UI immediately', async () => {
    const { store } = await setupAuthStore({
      token: 'persisted-token',
      user: HYDRATED_USER,
    });

    store.clearToken();

    expect(store.token()).toBeNull();
    expect(store.me()).toBeNull();
    expect(store.role()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
    expect(store.isReady()).toBe(true);
    expect(store.isHydrating()).toBe(false);
    expect(store.isLoginPending()).toBe(false);
    expect(store.shouldBlockUi()).toBe(false);
    expect(localStorage.getItem('qa.token')).toBeNull();
    expect(localStorage.getItem('qa.me')).toBeNull();
  });

  it('resets loginState back to idle when login does not return an access token', async () => {
    const input: AuthLoginInput = {
      email: 'user@example.com',
      password: 'secret',
    };
    const { store, apolloMock } = await setupAuthStore({
      mutateResult$: of({
        data: {
          login: {
            accessToken: null,
          },
        },
      }),
    });

    await expect(store.login(input)).rejects.toThrow(
      'Login mutation did not return accessToken.',
    );

    expect(apolloMock.query).not.toHaveBeenCalled();
    expect(store.isLoginPending()).toBe(false);
    expect(store.token()).toBeNull();
    expect(store.me()).toBeNull();
  });

  it('resets loginState back to idle when login transport fails before hydration', async () => {
    const input: AuthLoginInput = {
      email: 'user@example.com',
      password: 'secret',
    };
    const { store, apolloMock } = await setupAuthStore({
      mutateResult$: throwError(() => new Error('network down')),
    });

    await expect(store.login(input)).rejects.toThrow('network down');

    expect(apolloMock.query).not.toHaveBeenCalled();
    expect(store.isLoginPending()).toBe(false);
    expect(store.token()).toBeNull();
    expect(store.me()).toBeNull();
    expect(store.isReady()).toBe(true);
    expect(store.shouldBlockUi()).toBe(false);
  });
});
