import { adminOnlyGuard } from '@quest-app/web-util-auth';

import { Archive } from '../pages/archive/archive';
import { UserAdd } from '../pages/user-add/user-add';
import { UserCard } from '../pages/user-card/user-card';
import { UserEdit } from '../pages/user-edit/user-edit';
import { Users } from '../pages/users/users';
import { adminRoutes } from './admin.routes';

describe('adminRoutes', () => {
  it('keeps admin-only page routes, order, and titles stable', () => {
    expect(adminRoutes).toEqual([
      {
        path: 'users',
        component: Users,
        canActivate: [adminOnlyGuard],
        title: 'Пользователи — Квесты'
      },
      {
        path: 'users/add',
        component: UserAdd,
        canActivate: [adminOnlyGuard],
        title: 'Новый пользователь — Квесты'
      },
      {
        path: 'users/:id/edit',
        component: UserEdit,
        canActivate: [adminOnlyGuard],
        title: 'Редактирование пользователя — Квесты'
      },
      {
        path: 'users/:id',
        component: UserCard,
        canActivate: [adminOnlyGuard],
        title: 'Пользователь — Квесты'
      },
      {
        path: 'archive',
        component: Archive,
        canActivate: [adminOnlyGuard],
        title: 'Архив — Квесты'
      }
    ]);
  });
});
