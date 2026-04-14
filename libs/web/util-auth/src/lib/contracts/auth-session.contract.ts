import { InjectionToken, Signal } from '@angular/core';

import { AuthRole } from '../token/token-payload';

export interface AuthUser {
  id: string;
  email: string;
  userName: string;
  role: AuthRole;
}

export interface AuthLoginInput {
  email: string;
  password: string;
}

export interface AuthSessionPort {
  readonly token: Signal<string | null>;
  readonly me: Signal<AuthUser | null>;
  readonly role: Signal<AuthRole | null>;
  readonly isAuthenticated: Signal<boolean>;
  readonly isHydrating: Signal<boolean>;
  readonly isReady: Signal<boolean>;
  readonly isLoginPending: Signal<boolean>;
  readonly shouldBlockUi: Signal<boolean>;

  setToken(token: string): void;
  clearToken(): void;
  hydrate(): Promise<void>;
  ensureHydrated(): Promise<void>;
  login(input: AuthLoginInput): Promise<void>;
}

export const AUTH_SESSION = new InjectionToken<AuthSessionPort>('AUTH_SESSION');
