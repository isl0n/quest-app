import { Route } from '@angular/router';

import { guestOnlyGuard } from '@quest-app/web-util-auth';

import { ChangePassword } from '../pages/change-password/change-password';
import { Login } from '../pages/login/login';
import { Profile } from '../pages/profile/profile';

export const authRoutes: Route[] = [
  {
    path: 'login',
    component: Login,
    canActivate: [guestOnlyGuard],
    title: 'Вход',
  },
  {
    path: 'profile/password',
    component: ChangePassword,
    title: 'Смена пароля',
  },
  {
    path: 'profile',
    component: Profile,
    title: 'Профиль',
  },
];
