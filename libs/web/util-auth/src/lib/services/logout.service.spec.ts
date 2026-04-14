import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { vi } from 'vitest';

import { AUTH_LOGOUT_HANDLER } from '../contracts/logout-handler.contract';
import { AuthSessionService } from './auth-session.service';
import { LogoutService } from './logout.service';

describe('LogoutService', () => {
  let service: LogoutService;
  let router: Router;
  let authSessionMock: Pick<AuthSessionService, 'clearToken'>;
  let logoutHandlerMock: { onLogout: ReturnType<typeof vi.fn> };
  let navigateByUrlSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    authSessionMock = {
      clearToken: vi.fn(),
    };
    logoutHandlerMock = {
      onLogout: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        LogoutService,
        { provide: AuthSessionService, useValue: authSessionMock },
        { provide: AUTH_LOGOUT_HANDLER, useValue: logoutHandlerMock },
      ],
    });

    service = TestBed.inject(LogoutService);
    router = TestBed.inject(Router);
    navigateByUrlSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  });

  it('clears the session and redirects to /login by default', async () => {
    localStorage.setItem('qa.view.quests', '{"pageSize":10}');
    localStorage.setItem('qa.view.users', '{"pageSize":5}');
    localStorage.setItem('qa.view.archive', '{"pageSize":5}');
    localStorage.setItem('qa.view.profileResults', '{"take":20}');

    const result = await service.logout();

    expect(result).toBe(true);
    expect(authSessionMock.clearToken).toHaveBeenCalledTimes(1);
    expect(logoutHandlerMock.onLogout).toHaveBeenCalledWith({ reason: 'manual' });
    expect(localStorage.getItem('qa.view.quests')).toBeNull();
    expect(localStorage.getItem('qa.view.users')).toBeNull();
    expect(localStorage.getItem('qa.view.archive')).toBeNull();
    expect(localStorage.getItem('qa.view.profileResults')).toBeNull();

    const [redirect, extras] = navigateByUrlSpy.mock.calls[0] ?? [];

    expect(router.serializeUrl(redirect as UrlTree)).toBe('/login');
    expect(extras).toBeUndefined();
  });

  it('preserves the current route as returnUrl when requested', async () => {
    vi.spyOn(router, 'url', 'get').mockReturnValue('/quests/42?tab=active');

    const navigationExtras = { replaceUrl: true };

    await service.logout({
      reason: 'expired',
      preserveReturnUrl: true,
      navigationExtras,
    });

    expect(logoutHandlerMock.onLogout).toHaveBeenCalledWith({ reason: 'expired' });

    const [redirect, extras] = navigateByUrlSpy.mock.calls[0] ?? [];

    expect(router.serializeUrl(redirect as UrlTree)).toBe(
      '/login?returnUrl=%2Fquests%2F42%3Ftab%3Dactive',
    );
    expect(extras).toEqual(navigationExtras);
  });

  it('falls back to the browser location when router.url is still root during bootstrap logout', async () => {
    const previousUrl = window.location.href;

    vi.spyOn(router, 'url', 'get').mockReturnValue('/');
    window.history.replaceState({}, '', '/profile/password?mode=expired');

    await service.logout({
      reason: 'expired',
      preserveReturnUrl: true,
    });

    const [redirect] = navigateByUrlSpy.mock.calls[0] ?? [];

    expect(router.serializeUrl(redirect as UrlTree)).toBe(
      '/login?returnUrl=%2Fprofile%2Fpassword%3Fmode%3Dexpired',
    );

    window.history.replaceState({}, '', previousUrl);
  });

  it('still finishes logout when secondary logout side effects fail', async () => {
    logoutHandlerMock.onLogout.mockRejectedValueOnce(new Error('boom'));

    await expect(service.logout()).resolves.toBe(true);

    expect(authSessionMock.clearToken).toHaveBeenCalledTimes(1);
    expect(navigateByUrlSpy).toHaveBeenCalledTimes(1);
  });

  it('reuses the in-flight logout promise for concurrent calls', async () => {
    let resolveLogoutHandler!: () => void;

    logoutHandlerMock.onLogout.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolveLogoutHandler = resolve;
        }),
    );

    const firstLogout = service.logout({ reason: 'expired' });
    const secondLogout = service.logout({ reason: 'manual' });

    expect(secondLogout).toBe(firstLogout);
    expect(authSessionMock.clearToken).toHaveBeenCalledTimes(1);
    expect(logoutHandlerMock.onLogout).toHaveBeenCalledTimes(1);

    resolveLogoutHandler();

    await expect(firstLogout).resolves.toBe(true);
    expect(navigateByUrlSpy).toHaveBeenCalledTimes(1);
  });

  it('still clears the session and redirects when no optional logout handler is provided', async () => {
    TestBed.resetTestingModule();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        LogoutService,
        { provide: AuthSessionService, useValue: authSessionMock },
      ],
    });

    service = TestBed.inject(LogoutService);
    router = TestBed.inject(Router);
    navigateByUrlSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    await expect(service.logout()).resolves.toBe(true);

    expect(authSessionMock.clearToken).toHaveBeenCalledTimes(1);
    expect(navigateByUrlSpy).toHaveBeenCalledTimes(1);
  });

  it('returns the router navigation result when redirecting after logout', async () => {
    navigateByUrlSpy.mockResolvedValueOnce(false);

    await expect(service.logout()).resolves.toBe(false);

    expect(authSessionMock.clearToken).toHaveBeenCalledTimes(1);
    expect(logoutHandlerMock.onLogout).toHaveBeenCalledWith({ reason: 'manual' });
  });
});
