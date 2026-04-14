import { adminOnlyGuard } from '@quest-app/web-util-auth';

import { QuestAdd } from '../pages/quest-add/quest-add';
import { QuestCard } from '../pages/quest-card/quest-card';
import { QuestEdit } from '../pages/quest-edit/quest-edit';
import { QuestImport } from '../pages/quest-import/quest-import';
import { QuestPlay } from '../pages/quest-play/quest-play';
import { QuestsList } from '../pages/quests-list/quests-list';
import { questsRoutes } from './quests.routes';

describe('questsRoutes', () => {
  it('keeps public and admin quest routes, order, and titles stable', () => {
    expect(questsRoutes).toEqual([
      {
        path: '',
        component: QuestsList,
        title: 'Квесты'
      },
      {
        path: 'add',
        component: QuestAdd,
        canActivate: [adminOnlyGuard],
        title: 'Новый квест — Квесты'
      },
      {
        path: 'import',
        component: QuestImport,
        canActivate: [adminOnlyGuard],
        title: 'Импорт квестов — Квесты'
      },
      {
        path: ':id/edit',
        component: QuestEdit,
        canActivate: [adminOnlyGuard],
        title: 'Редактирование квеста — Квесты'
      },
      {
        path: ':id/play',
        component: QuestPlay,
        title: 'Прохождение квеста'
      },
      {
        path: ':id',
        component: QuestCard,
        title: 'Квест'
      }
    ]);
  });
});
