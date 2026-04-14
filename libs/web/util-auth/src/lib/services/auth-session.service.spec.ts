import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import {
  AUTH_SESSION,
  type AuthLoginInput,
  type AuthSessionPort,
  type AuthUser,
} from '../contracts/auth-session.contract';
import { AuthSessionService } from './auth-session.service';

function toBase64Url(value: string): string {
  return btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/u, '');
}

function createToken(payload: unknown): string {
  return `header.${toBase64Url(JSON.stringify(payload))}.signature`;
}

describe('AuthSessionService', () => {
  let authSessionMock: AuthSessionPort;
  let service: AuthSessionService;
  let tokenSignal: ReturnType<typeof signal<string | null>>;
  let roleSignal: ReturnType<typeof signal<'ADMIN' | 'USER' | null>>;

  beforeEach(() => {
    tokenSignal = signal<string | null>(null);
    roleSignal = signal<'ADMIN' | 'USER' | null>(null);

    authSessionMock = {
      token: tokenSignal,
      me: signal<AuthUser | null>(null),
      role: roleSignal,
      isAuthenticated: signal(false),
      isHydrating: signal(false),
      isReady: signal(true),
      isLoginPending: signal(false),
      shouldBlockUi: signal(false),
      setToken: vi.fn(),
      clearToken: vi.fn(),
      hydrate: vi.fn().mockResolvedValue(undefined),
      ensureHydrated: vi.fn().mockResolvedValue(undefined),
      login: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      providers: [
        AuthSessionService,
        { provide: AUTH_SESSION, useValue: authSessionMock },
      ],
    });

    service = TestBed.inject(AuthSessionService);
  });

  it('derives token payload and admin flag from the injected auth session state', () => {
    tokenSignal.set(
      createToken({
        sub: 'user-1',
        email: 'admin@example.com',
        role: 'ADMIN',
        exp: 1700000000,
      }),
    );
    roleSignal.set('ADMIN');

    expect(service.tokenPayload()).toEqual({
      sub: 'user-1',
      email: 'admin@example.com',
      role: 'ADMIN',
      exp: 1700000000,
    });
    expect(service.isAdmin()).toBe(true);

    tokenSignal.set(null);
    roleSignal.set('USER');

    expect(service.tokenPayload()).toBeNull();
    expect(service.isAdmin()).toBe(false);
  });

  it('reuses the same auth state signals exposed by the auth session port', () => {
    expect(service.token).toBe(authSessionMock.token);
    expect(service.me).toBe(authSessionMock.me);
    expect(service.role).toBe(authSessionMock.role);
    expect(service.isAuthenticated).toBe(authSessionMock.isAuthenticated);
    expect(service.isHydrating).toBe(authSessionMock.isHydrating);
    expect(service.isReady).toBe(authSessionMock.isReady);
    expect(service.isLoginPending).toBe(authSessionMock.isLoginPending);
    expect(service.shouldBlockUi).toBe(authSessionMock.shouldBlockUi);
  });

  it('delegates session mutations and async wrappers to the auth session port', async () => {
    const input: AuthLoginInput = {
      email: 'user@example.com',
      password: 'secret',
    };

    service.setToken('jwt-token');
    service.clearToken();
    await service.hydrate();
    await service.ensureHydrated();
    await service.login(input);

    expect(authSessionMock.setToken).toHaveBeenCalledWith('jwt-token');
    expect(authSessionMock.clearToken).toHaveBeenCalledTimes(1);
    expect(authSessionMock.hydrate).toHaveBeenCalledTimes(1);
    expect(authSessionMock.ensureHydrated).toHaveBeenCalledTimes(1);
    expect(authSessionMock.login).toHaveBeenCalledWith(input);
  });
});
