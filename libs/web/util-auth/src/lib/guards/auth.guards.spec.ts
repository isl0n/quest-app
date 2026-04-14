import { TestBed } from '@angular/core/testing';
import {
  convertToParamMap,
  provideRouter,
  Router,
  UrlTree,
} from '@angular/router';
import { vi } from 'vitest';

import { AuthSessionService } from '../services/auth-session.service';
import {
  adminOnlyGuard,
  authOnlyGuard,
  guestOnlyGuard,
  landingRedirectGuard,
} from './auth.guards';

describe('auth guards', () => {
  let router: Router;
  let authSessionMock: AuthSessionService;
  let ensureHydratedMock: ReturnType<typeof vi.fn>;
  let isAuthenticatedMock: ReturnType<typeof vi.fn>;
  let isAdminMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    ensureHydratedMock = vi.fn().mockResolvedValue(undefined);
    isAuthenticatedMock = vi.fn().mockReturnValue(false);
    isAdminMock = vi.fn().mockReturnValue(false);
    authSessionMock = {
      ensureHydrated: ensureHydratedMock,
      isAuthenticated: isAuthenticatedMock,
      isAdmin: isAdminMock,
    } as unknown as AuthSessionService;

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthSessionService, useValue: authSessionMock },
      ],
    });

    router = TestBed.inject(Router);
  });

  it('landingRedirectGuard sends authenticated users to the default authenticated route', async () => {
    isAuthenticatedMock.mockReturnValue(true);

    const result = await TestBed.runInInjectionContext(() =>
      landingRedirectGuard({} as never, {} as never),
    );

    expect(ensureHydratedMock).toHaveBeenCalledTimes(1);
    expect(router.serializeUrl(result as UrlTree)).toBe('/profile');
  });

  it('landingRedirectGuard sends guests to /login', async () => {
    const result = await TestBed.runInInjectionContext(() =>
      landingRedirectGuard({} as never, {} as never),
    );

    expect(router.serializeUrl(result as UrlTree)).toBe('/login');
  });

  it('authOnlyGuard allows authenticated users through', async () => {
    isAuthenticatedMock.mockReturnValue(true);

    const result = await TestBed.runInInjectionContext(() =>
      authOnlyGuard({} as never, { url: '/quests' } as never),
    );

    expect(ensureHydratedMock).toHaveBeenCalledTimes(1);
    expect(result).toBe(true);
  });

  it('authOnlyGuard redirects guests to login with a safe returnUrl', async () => {
    const result = await TestBed.runInInjectionContext(() =>
      authOnlyGuard({} as never, { url: '/quests/42/play?mode=preview' } as never),
    );

    expect(router.serializeUrl(result as UrlTree)).toBe(
      '/login?returnUrl=%2Fquests%2F42%2Fplay%3Fmode%3Dpreview',
    );
  });

  it('guestOnlyGuard allows guests and redirects authenticated users to the safe post-login target', async () => {
    const guestResult = await TestBed.runInInjectionContext(() =>
      guestOnlyGuard(
        { queryParamMap: convertToParamMap({ returnUrl: '/quests' }) } as never,
        {} as never,
      ),
    );

    expect(guestResult).toBe(true);

    isAuthenticatedMock.mockReturnValue(true);

    const authResult = await TestBed.runInInjectionContext(() =>
      guestOnlyGuard(
        { queryParamMap: convertToParamMap({ returnUrl: '/quests' }) } as never,
        {} as never,
      ),
    );

    expect(router.serializeUrl(authResult as UrlTree)).toBe('/quests');
  });

  it('guestOnlyGuard falls back to /profile for unsafe returnUrl values', async () => {
    isAuthenticatedMock.mockReturnValue(true);

    const result = await TestBed.runInInjectionContext(() =>
      guestOnlyGuard(
        { queryParamMap: convertToParamMap({ returnUrl: '/login' }) } as never,
        {} as never,
      ),
    );

    expect(router.serializeUrl(result as UrlTree)).toBe('/profile');
  });

  it('guestOnlyGuard still hydrates the session before allowing guests through', async () => {
    const result = await TestBed.runInInjectionContext(() =>
      guestOnlyGuard(
        { queryParamMap: convertToParamMap({ returnUrl: '/quests' }) } as never,
        {} as never,
      ),
    );

    expect(result).toBe(true);
    expect(ensureHydratedMock).toHaveBeenCalledTimes(1);
  });

  it('adminOnlyGuard allows admins and redirects everyone else to the default authenticated route', async () => {
    isAdminMock.mockReturnValue(true);

    const adminResult = await TestBed.runInInjectionContext(() =>
      adminOnlyGuard({} as never, {} as never),
    );

    expect(adminResult).toBe(true);

    isAdminMock.mockReturnValue(false);

    const nonAdminResult = await TestBed.runInInjectionContext(() =>
      adminOnlyGuard({} as never, {} as never),
    );

    expect(router.serializeUrl(nonAdminResult as UrlTree)).toBe('/profile');
  });

  it('adminOnlyGuard hydrates the session before evaluating admin access', async () => {
    await TestBed.runInInjectionContext(() =>
      adminOnlyGuard({} as never, {} as never),
    );

    expect(ensureHydratedMock).toHaveBeenCalledTimes(1);
  });
});
