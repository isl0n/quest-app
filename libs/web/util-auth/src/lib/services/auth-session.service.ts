import { Injectable, computed, inject } from '@angular/core';

import { AUTH_SESSION, AuthLoginInput } from '../contracts/auth-session.contract';
import { parseAuthTokenPayload } from '../token/token-payload';

@Injectable({ providedIn: 'root' })
export class AuthSessionService {
  private readonly authSession = inject(AUTH_SESSION);

  readonly token = this.authSession.token;
  readonly me = this.authSession.me;
  readonly role = this.authSession.role;
  readonly isAuthenticated = this.authSession.isAuthenticated;
  readonly isHydrating = this.authSession.isHydrating;
  readonly isReady = this.authSession.isReady;
  readonly isLoginPending = this.authSession.isLoginPending;
  readonly shouldBlockUi = this.authSession.shouldBlockUi;

  readonly tokenPayload = computed(() => parseAuthTokenPayload(this.token()));
  readonly isAdmin = computed(() => this.role() === 'ADMIN');

  setToken(token: string): void {
    this.authSession.setToken(token);
  }

  clearToken(): void {
    this.authSession.clearToken();
  }

  hydrate(): Promise<void> {
    return this.authSession.hydrate();
  }

  ensureHydrated(): Promise<void> {
    return this.authSession.ensureHydrated();
  }

  login(input: AuthLoginInput): Promise<void> {
    return this.authSession.login(input);
  }
}
