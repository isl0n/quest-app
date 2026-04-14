import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import {
  createLoginRedirect,
  getDefaultAuthenticatedRoute,
  getPostLoginRedirectUrl,
  getReturnUrl,
} from './auth-redirects';

describe('auth redirect helpers', () => {
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });

    router = TestBed.inject(Router);
  });

  it('accepts only safe application return urls', () => {
    expect(getReturnUrl('/quests?tab=active#top')).toBe('/quests?tab=active#top');
    expect(getReturnUrl('/profile')).toBe('/profile');
    expect(getReturnUrl(null)).toBeNull();
    expect(getReturnUrl(undefined)).toBeNull();
    expect(getReturnUrl('quests')).toBeNull();
    expect(getReturnUrl('//evil.example')).toBeNull();
    expect(getReturnUrl('/login')).toBeNull();
    expect(getReturnUrl('/login?returnUrl=/quests')).toBeNull();
  });

  it('creates a login redirect with a safe return url when present', () => {
    const redirect = createLoginRedirect(router, '/quests?tab=active');

    expect(router.serializeUrl(redirect)).toBe(
      '/login?returnUrl=%2Fquests%3Ftab%3Dactive',
    );
  });

  it('omits the returnUrl query param for unsafe redirect targets', () => {
    const redirect = createLoginRedirect(router, 'quests');

    expect(router.serializeUrl(redirect)).toBe('/login');
  });

  it('returns the stable default route for authenticated users', () => {
    expect(getDefaultAuthenticatedRoute()).toBe('/profile');
  });

  it('prefers a safe return url after login and falls back otherwise', () => {
    expect(
      getPostLoginRedirectUrl({ returnUrl: '/quests/123/play?mode=preview' }),
    ).toBe('/quests/123/play?mode=preview');
    expect(getPostLoginRedirectUrl({ returnUrl: '/login' })).toBe('/profile');
    expect(getPostLoginRedirectUrl({ returnUrl: 'quests' })).toBe('/profile');
    expect(getPostLoginRedirectUrl({})).toBe('/profile');
  });
});
