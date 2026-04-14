import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import {
  createLoginRedirect,
  getPostLoginRedirectUrl
} from '../redirects/auth-redirects';
import { AuthSessionService } from '../services/auth-session.service';

export const landingRedirectGuard: CanActivateFn = async () => {
  const router = inject(Router);
  const authSession = inject(AuthSessionService);

  await authSession.ensureHydrated();

  return authSession.isAuthenticated()
    ? router.parseUrl(getPostLoginRedirectUrl({}))
    : router.parseUrl('/login');
};

export const authOnlyGuard: CanActivateFn = async (_route, state) => {
  const router = inject(Router);
  const authSession = inject(AuthSessionService);

  await authSession.ensureHydrated();

  if (authSession.isAuthenticated()) {
    return true;
  }

  return createLoginRedirect(router, state.url);
};

export const guestOnlyGuard: CanActivateFn = async (route) => {
  const router = inject(Router);
  const authSession = inject(AuthSessionService);

  await authSession.ensureHydrated();

  if (!authSession.isAuthenticated()) {
    return true;
  }

  const requestedReturnUrl = route.queryParamMap.get('returnUrl');

  return router.parseUrl(
    getPostLoginRedirectUrl({
      returnUrl: requestedReturnUrl
    })
  );
};

export const adminOnlyGuard: CanActivateFn = async () => {
  const router = inject(Router);
  const authSession = inject(AuthSessionService);

  await authSession.ensureHydrated();

  if (authSession.isAdmin()) {
    return true;
  }

  return router.parseUrl(getPostLoginRedirectUrl({}));
};
