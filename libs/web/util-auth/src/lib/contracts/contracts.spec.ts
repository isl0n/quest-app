import { signal } from '@angular/core';
import { vi } from 'vitest';

import {
  AUTH_LOGOUT_HANDLER,
  AUTH_SESSION,
  type AuthLoginInput,
  type AuthLogoutHandler,
  type AuthSessionPort,
  type AuthUser
} from '../../index';

describe('web-util-auth contracts', () => {
  it('keeps auth session token contracts stable for injection and runtime usage', async () => {
    const authUser: AuthUser = {
      id: 'user-1',
      email: 'roman@example.com',
      userName: 'Roman',
      role: 'ADMIN'
    };
    const loginInput: AuthLoginInput = {
      email: 'roman@example.com',
      password: 'secret-pass'
    };
    const session: AuthSessionPort = {
      token: signal('jwt-token'),
      me: signal(authUser),
      role: signal('ADMIN'),
      isAuthenticated: signal(true),
      isHydrating: signal(false),
      isReady: signal(true),
      isLoginPending: signal(false),
      shouldBlockUi: signal(false),
      setToken: vi.fn(),
      clearToken: vi.fn(),
      hydrate: vi.fn().mockResolvedValue(undefined),
      ensureHydrated: vi.fn().mockResolvedValue(undefined),
      login: vi.fn().mockResolvedValue(undefined)
    };

    session.setToken('next-token');
    await session.login(loginInput);

    expect(session.me()).toEqual(authUser);
    expect(session.role()).toBe('ADMIN');
    expect(session.isAuthenticated()).toBe(true);
    expect(session.setToken).toHaveBeenCalledWith('next-token');
    expect(session.login).toHaveBeenCalledWith(loginInput);
    expect(String(AUTH_SESSION)).toContain('AUTH_SESSION');
  });

  it('keeps logout handler reasons stable for manual and expired flows', () => {
    const logoutHandler: AuthLogoutHandler = {
      onLogout: vi.fn()
    };

    logoutHandler.onLogout({ reason: 'manual' });
    logoutHandler.onLogout({ reason: 'expired' });

    expect(logoutHandler.onLogout).toHaveBeenNthCalledWith(1, {
      reason: 'manual'
    });
    expect(logoutHandler.onLogout).toHaveBeenNthCalledWith(2, {
      reason: 'expired'
    });
    expect(String(AUTH_LOGOUT_HANDLER)).toContain('AUTH_LOGOUT_HANDLER');
  });
});
