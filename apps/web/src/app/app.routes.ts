import { CanMatchFn, Route, UrlSegment } from '@angular/router';

import { AppShellComponent } from '@quest-app/web-ui';
import {
  authOnlyGuard,
  landingRedirectGuard,
} from '@quest-app/web-util-auth';

import { LandingRedirect } from './pages/landing-redirect/landing-redirect';
import { NotFound } from './pages/not-found/not-found';

const loginOnlyMatcher: CanMatchFn = (_route, segments: UrlSegment[]) =>
  segments[0]?.path === 'login';

export const appRoutes: Route[] = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [landingRedirectGuard],
    component: LandingRedirect,
  },
  {
    path: '',
    canMatch: [loginOnlyMatcher],
    loadChildren: () =>
      import('@quest-app/web-feature-auth').then((m) => m.authRoutes),
  },
  {
    path: '',
    canActivate: [authOnlyGuard],
    component: AppShellComponent,
    children: [
      {
        path: '',
        loadChildren: () =>
          import('@quest-app/web-feature-auth').then((m) => m.authRoutes),
      },
      {
        path: 'quests',
        loadChildren: () =>
          import('@quest-app/web-feature-quests').then((m) => m.questsRoutes),
      },
      {
        path: '',
        loadChildren: () =>
          import('@quest-app/web-feature-admin').then((m) => m.adminRoutes),
      },
    ],
  },
  {
    path: '**',
    component: NotFound,
    title: 'Страница не найдена',
  },
];
