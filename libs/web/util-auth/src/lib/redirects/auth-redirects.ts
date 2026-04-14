import { Router, UrlTree } from '@angular/router';

const FALLBACK_AUTH_ROUTE = '/profile';
const LOGIN_ROUTE = '/login';

export function getReturnUrl(value: string | null | undefined): string | null {
  if (!value || !value.startsWith('/')) return null;
  if (value.startsWith('//')) return null;
  if (value.startsWith(LOGIN_ROUTE)) return null;
  return value;
}

export function createLoginRedirect(
  router: Router,
  returnUrl?: string | null
): UrlTree {
  const safeReturnUrl = getReturnUrl(returnUrl);

  return router.createUrlTree([LOGIN_ROUTE], {
    queryParams: safeReturnUrl ? { returnUrl: safeReturnUrl } : undefined
  });
}

export function getDefaultAuthenticatedRoute(): string {
  return FALLBACK_AUTH_ROUTE;
}

export function getPostLoginRedirectUrl(options: {
  returnUrl?: string | null;
}): string {
  return getReturnUrl(options.returnUrl) ?? getDefaultAuthenticatedRoute();
}
