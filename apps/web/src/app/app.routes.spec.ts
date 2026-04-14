import { CanMatchFn, UrlSegment } from '@angular/router';

import { AppShellComponent } from '@quest-app/web-ui';
import {
  authOnlyGuard,
  landingRedirectGuard
} from '@quest-app/web-util-auth';

import { appRoutes } from './app.routes';
import { LandingRedirect } from './pages/landing-redirect/landing-redirect';
import { NotFound } from './pages/not-found/not-found';

describe('appRoutes', () => {
  it('keeps the landing redirect route on the root path', () => {
    expect(appRoutes[0]).toMatchObject({
      path: '',
      pathMatch: 'full',
      component: LandingRedirect,
      canActivate: [landingRedirectGuard]
    });
  });

  it('keeps the login-only matcher scoped to the /login entrypoint', () => {
    const loginRoute = appRoutes[1];
    const matcher = loginRoute.canMatch?.[0] as CanMatchFn;

    expect(typeof matcher).toBe('function');
    expect(matcher({} as never, [new UrlSegment('login', {})])).toBe(true);
    expect(matcher({} as never, [new UrlSegment('profile', {})])).toBe(false);
  });

  it('keeps the authenticated shell route and wildcard fallback intact', () => {
    expect(appRoutes[2]).toMatchObject({
      path: '',
      component: AppShellComponent,
      canActivate: [authOnlyGuard]
    });
    expect(appRoutes[2].children).toHaveLength(3);
    expect(appRoutes[3]).toMatchObject({
      path: '**',
      component: NotFound,
      title: 'Страница не найдена'
    });
  });

  it('loads the auth feature routes for both guest and authenticated login/profile entrypoints', async () => {
    const guestAuthRoutes = await appRoutes[1].loadChildren?.();
    const shellAuthRoutes = await appRoutes[2].children?.[0].loadChildren?.();

    expect(Array.isArray(guestAuthRoutes)).toBe(true);
    expect(guestAuthRoutes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: 'login', title: 'Вход' }),
        expect.objectContaining({ path: 'profile', title: 'Профиль' }),
      ]),
    );
    expect(shellAuthRoutes).toEqual(guestAuthRoutes);
  });

  it('loads the quest and admin feature route bundles from the authenticated shell', async () => {
    const questRoutes = await appRoutes[2].children?.[1].loadChildren?.();
    const adminRoutes = await appRoutes[2].children?.[2].loadChildren?.();

    expect(questRoutes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: '', title: 'Квесты' }),
        expect.objectContaining({ path: ':id', title: 'Квест' }),
        expect.objectContaining({ path: ':id/play', title: 'Прохождение квеста' }),
      ]),
    );
    expect(adminRoutes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: 'users', title: 'Пользователи — Квесты' }),
        expect.objectContaining({ path: 'archive', title: 'Архив — Квесты' }),
      ]),
    );
  });
});
