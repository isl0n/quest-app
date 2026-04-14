import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => Record<string, unknown>
>;

const userSession = {
  id: 'user-controls-reset-refresh',
  email: 'user@quest.app',
  userName: 'user',
  role: 'USER',
} as const;

const adminSession = {
  id: 'admin-controls-reset-refresh',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

test.describe('controls panel reset and refresh flow', () => {
  test('USER quests panel refresh keeps applied args and reset returns baseline args', async ({
    page,
  }) => {
    const questsRequests: GraphQlBody[] = [];
    const quests = [
      makeQuest('quest-reset-1', 'Маршрут Альфа', '2026-04-07T10:01:00.000Z'),
      makeQuest('quest-reset-2', 'Маршрут Зета', '2026-04-07T10:02:00.000Z'),
      makeQuest('quest-reset-3', 'Лунный курс', '2026-04-07T10:03:00.000Z'),
    ];

    await seedSession(page, userSession, 'e2e-controls-reset-user-quests');
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      Quests: (body) => {
        questsRequests.push(body);

        const args = body.variables?.['args'] as
          | {
              filter?: { titleContains?: string };
              orderBy?: Array<{ field?: 'CreatedAt' | 'Title'; direction?: 'asc' | 'desc' }>;
              take?: number;
              skip?: number;
            }
          | undefined;
        const titleContains =
          args?.filter?.titleContains?.trim().toLowerCase() ?? '';
        const orderField = args?.orderBy?.[0]?.field ?? 'CreatedAt';
        const orderDirection = args?.orderBy?.[0]?.direction ?? 'desc';

        const filtered = quests.filter((item) =>
          titleContains ? item.title.toLowerCase().includes(titleContains) : true
        );
        const sorted = [...filtered].sort((left, right) => {
          const direction = orderDirection === 'asc' ? 1 : -1;

          if (orderField === 'Title') {
            return left.title.localeCompare(right.title, 'ru') * direction;
          }

          return (
            (new Date(left.createdAt).getTime() -
              new Date(right.createdAt).getTime()) * direction
          );
        });

        return {
          questsPage: {
            __typename: 'QuestPage',
            items: sorted.map((quest) => ({
              __typename: 'Quest',
              id: quest.id,
              title: quest.title,
              description: quest.description,
              createdAt: quest.createdAt,
              isDraft: false,
              author: {
                __typename: 'User',
                id: quest.author.id,
                userName: quest.author.userName,
              },
              _count: {
                __typename: 'QuestCountOutputType',
                questions: quest._count.questions,
              },
            })),
            totalCount: sorted.length,
          },
        };
      },
    });

    await page.goto('/quests');

    await expect(page.locator('.qa-quests-list__card')).toHaveCount(3);
    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page.getByRole('textbox', { name: 'Поиск по названию' }).fill('  маршрут  ');
    await page.getByRole('combobox', { name: 'Сортировка' }).selectOption({
      label: 'По названию: Я → А',
    });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-quests-list__card')).toHaveCount(2);
    expect(questsRequests[1]?.variables?.['args']).toEqual({
      skip: 0,
      take: 6,
      orderBy: [{ field: 'Title', direction: 'desc' }],
      filter: {
        titleContains: 'маршрут',
      },
    });

    await page.locator('.qa-list-controls-panel__collapse-button').click();
    await page.getByRole('button', { name: 'Обновить' }).click();
    await expect.poll(() => questsRequests.length).toBe(3);

    expect(questsRequests[2]?.variables?.['args']).toEqual({
      skip: 0,
      take: 6,
      orderBy: [{ field: 'Title', direction: 'desc' }],
      filter: {
        titleContains: 'маршрут',
      },
    });

    await page.getByRole('button', { name: 'Сбросить' }).click();
    await expect.poll(() => questsRequests.length).toBe(4);

    await expect(page.locator('.qa-quests-list__card')).toHaveCount(3);
    expect(questsRequests[3]?.variables?.['args']).toEqual({
      skip: 0,
      take: 6,
      orderBy: [{ field: 'CreatedAt', direction: 'desc' }],
    });

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await expect(page.getByRole('textbox', { name: 'Поиск по названию' })).toHaveValue('');
    await expect(page.getByRole('combobox', { name: 'Сортировка' })).toHaveValue(
      'createdAt:desc'
    );
  });

  test('USER profile panel refresh keeps applied args and reset returns baseline args', async ({
    page,
  }) => {
    const resultsRequests: GraphQlBody[] = [];
    const results = [
      makeProfileResult('profile-reset-1', 'quest-a', 'Альфа маршрут', 8),
      makeProfileResult('profile-reset-2', 'quest-b', 'Бета орбита', 6),
      makeProfileResult('profile-reset-3', 'quest-b', 'Бета орбита', 9),
      makeProfileResult('profile-reset-4', 'quest-c', 'Гамма протокол', 7),
    ];

    await seedSession(page, userSession, 'e2e-controls-reset-user-profile');
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      MyQuestTotalResults: (body) => {
        resultsRequests.push(body);

        const args = body.variables?.['args'] as
          | {
              questId?: string;
              take?: number;
            }
          | undefined;
        const questId = args?.questId ?? null;
        const take = typeof args?.take === 'number' ? args.take : 10;
        const filtered = results.filter((item) => (questId ? item.questId === questId : true));

        return {
          myQuestTotalResults: filtered.slice(0, take).map((item) => ({
            __typename: 'QuestResult',
            id: item.id,
            completedAt: item.completedAt,
            score: item.score,
            questId: item.questId,
            quest: {
              __typename: 'Quest',
              title: item.questTitle,
            },
          })),
        };
      },
    });

    await page.goto('/profile');

    await expect(page.locator('.qa-result-card')).toHaveCount(4);
    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page.getByRole('combobox', { name: 'Квест' }).selectOption({
      label: 'Бета орбита',
    });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-result-card')).toHaveCount(2);
    expect(resultsRequests[1]?.variables?.['args']).toEqual({
      take: 10,
      questId: 'quest-b',
    });

    await page.locator('.qa-list-controls-panel__collapse-button').click();
    await page.getByRole('button', { name: 'Обновить' }).click();
    await expect.poll(() => resultsRequests.length).toBe(3);

    expect(resultsRequests[2]?.variables?.['args']).toEqual({
      take: 10,
      questId: 'quest-b',
    });

    await page.getByRole('button', { name: 'Сбросить' }).click();
    await expect.poll(() => resultsRequests.length).toBe(4);

    await expect(page.locator('.qa-result-card')).toHaveCount(4);
    expect(resultsRequests[3]?.variables?.['args']).toEqual({ take: 10 });

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await expect(page.getByRole('combobox', { name: 'Квест' })).toHaveValue('');
  });

  test('ADMIN users panel refresh keeps applied args and reset returns baseline args', async ({
    page,
  }) => {
    const usersRequests: GraphQlBody[] = [];
    const users = [
      makeUser('user-reset-1', 'Спутник', 'sputnik@quest.app', 'USER'),
      makeUser('user-reset-2', 'Спутница', 'sputnika@quest.app', 'USER'),
      makeUser('user-reset-3', 'Админ', 'admin2@quest.app', 'ADMIN'),
    ];

    await seedSession(page, adminSession, 'e2e-controls-reset-admin-users');
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      Users: (body) => {
        usersRequests.push(body);

        const args = body.variables?.['args'] as
          | {
              filter?: { userNameContains?: string; role?: 'ADMIN' | 'USER' };
              orderBy?: Array<{ field?: 'UserName'; direction?: 'asc' | 'desc' }>;
              take?: number;
              skip?: number;
            }
          | undefined;
        const userNameContains =
          args?.filter?.userNameContains?.trim().toLowerCase() ?? '';
        const role = args?.filter?.role ?? null;

        const filtered = users.filter((item) => {
          if (userNameContains && !item.userName.toLowerCase().includes(userNameContains)) {
            return false;
          }

          if (role && item.role !== role) {
            return false;
          }

          return true;
        });

        return {
          usersPage: {
            __typename: 'UserPage',
            items: filtered.map((user) => ({
              __typename: 'User',
              id: user.id,
              userName: user.userName,
              email: user.email,
              role: user.role,
            })),
            totalCount: filtered.length,
          },
        };
      },
    });

    await page.goto('/users');

    await expect(page.locator('.qa-users__user-card')).toHaveCount(3);
    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page.getByRole('textbox', { name: 'Имя пользователя' }).fill('  спут  ');
    await page.getByRole('combobox', { name: 'Роль' }).selectOption({
      label: 'Только пользователи',
    });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-users__user-card')).toHaveCount(2);
    expect(usersRequests[1]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'UserName', direction: 'asc' }],
      filter: {
        userNameContains: 'спут',
        role: 'USER',
      },
    });

    await page.locator('.qa-list-controls-panel__collapse-button').click();
    await page.getByRole('button', { name: 'Обновить' }).click();
    await expect.poll(() => usersRequests.length).toBe(3);

    expect(usersRequests[2]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'UserName', direction: 'asc' }],
      filter: {
        userNameContains: 'спут',
        role: 'USER',
      },
    });

    await page.getByRole('button', { name: 'Сбросить' }).click();
    await expect.poll(() => usersRequests.length).toBe(4);

    await expect(page.locator('.qa-users__user-card')).toHaveCount(3);
    expect(usersRequests[3]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'UserName', direction: 'asc' }],
    });

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await expect(page.getByRole('textbox', { name: 'Имя пользователя' })).toHaveValue('');
    await expect(page.getByRole('combobox', { name: 'Роль' })).toHaveValue('all');
  });

  test('ADMIN archive panel refresh keeps applied args and reset returns baseline args', async ({
    page,
  }) => {
    const archiveRequests: GraphQlBody[] = [];
    const archiveItems = [
      makeArchive('archive-reset-1', 'Роман', 'дубликат', 6),
      makeArchive('archive-reset-2', 'Роман', 'архив по сроку', 8),
      makeArchive('archive-reset-3', 'Ирина', 'дубликат', 9),
    ];

    await seedSession(page, adminSession, 'e2e-controls-reset-admin-archive');
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      QuestResultArchives: (body) => {
        archiveRequests.push(body);

        const args = body.variables?.['args'] as
          | {
              filter?: { userNameContains?: string; reasonContains?: string };
              orderBy?: Array<{ field?: 'ArchivedAt' | 'Score'; direction?: 'asc' | 'desc' }>;
              take?: number;
              skip?: number;
            }
          | undefined;
        const userNameContains =
          args?.filter?.userNameContains?.trim().toLowerCase() ?? '';
        const reasonContains =
          args?.filter?.reasonContains?.trim().toLowerCase() ?? '';
        const orderField = args?.orderBy?.[0]?.field ?? 'ArchivedAt';
        const orderDirection = args?.orderBy?.[0]?.direction ?? 'desc';

        const filtered = archiveItems.filter((item) => {
          if (
            userNameContains &&
            !item.user.userName.toLowerCase().includes(userNameContains)
          ) {
            return false;
          }

          if (
            reasonContains &&
            !(item.reason?.toLowerCase() ?? '').includes(reasonContains)
          ) {
            return false;
          }

          return true;
        });

        const sorted = [...filtered].sort((left, right) => {
          const direction = orderDirection === 'asc' ? 1 : -1;

          if (orderField === 'Score') {
            return (left.score - right.score) * direction;
          }

          return (
            (new Date(left.archivedAt).getTime() -
              new Date(right.archivedAt).getTime()) * direction
          );
        });

        return {
          questResultArchivesPage: {
            __typename: 'QuestResultArchivePage',
            items: sorted.map((item) => ({
              __typename: 'QuestResultArchive',
              id: item.id,
              score: item.score,
              completedAt: item.completedAt,
              archivedAt: item.archivedAt,
              reason: item.reason,
              user: {
                __typename: 'User',
                id: item.user.id,
                userName: item.user.userName,
              },
              quest: {
                __typename: 'Quest',
                id: item.quest.id,
                title: item.quest.title,
              },
              archivedBy: {
                __typename: 'User',
                userName: item.archivedBy.userName,
              },
            })),
            totalCount: sorted.length,
          },
        };
      },
    });

    await page.goto('/archive');

    await expect(page.locator('.qa-archive__item-card')).toHaveCount(3);
    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page.getByRole('textbox', { name: 'Имя пользователя' }).fill('  роман  ');
    await page.getByRole('textbox', { name: 'Причина содержит' }).fill('дубликат');
    await page.getByRole('combobox', { name: 'Сортировка' }).selectOption({
      label: 'По баллам: меньше → больше',
    });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-archive__item-card')).toHaveCount(1);
    expect(archiveRequests[1]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'Score', direction: 'asc' }],
      filter: {
        userNameContains: 'роман',
        reasonContains: 'дубликат',
      },
    });

    await page.locator('.qa-list-controls-panel__collapse-button').click();
    await page.getByRole('button', { name: 'Обновить' }).click();
    await expect.poll(() => archiveRequests.length).toBe(3);

    expect(archiveRequests[2]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'Score', direction: 'asc' }],
      filter: {
        userNameContains: 'роман',
        reasonContains: 'дубликат',
      },
    });

    await page.getByRole('button', { name: 'Сбросить' }).click();
    await expect.poll(() => archiveRequests.length).toBe(4);

    await expect(page.locator('.qa-archive__item-card')).toHaveCount(3);
    expect(archiveRequests[3]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'ArchivedAt', direction: 'desc' }],
    });

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await expect(page.getByRole('textbox', { name: 'Имя пользователя' })).toHaveValue('');
    await expect(page.getByRole('textbox', { name: 'Причина содержит' })).toHaveValue('');
    await expect(page.getByRole('combobox', { name: 'Сортировка' })).toHaveValue(
      'archivedAt:desc'
    );
  });
});

function makeQuest(id: string, title: string, createdAt: string) {
  return {
    id,
    title,
    description: `Описание для ${title}.`,
    createdAt,
    author: {
      id: 'author-reset',
      userName: 'Автор',
      email: 'author@quest.app',
    },
    _count: {
      questions: 2,
    },
  };
}

function makeProfileResult(
  id: string,
  questId: string,
  questTitle: string,
  score: number
) {
  const daySuffix = id.endsWith('1')
    ? '01'
    : id.endsWith('2')
      ? '02'
      : id.endsWith('3')
        ? '03'
        : '04';

  return {
    id,
    completedAt: `2026-04-${daySuffix}T08:00:00.000Z`,
    score,
    questId,
    questTitle,
  };
}

function makeUser(
  id: string,
  userName: string,
  email: string,
  role: 'ADMIN' | 'USER'
) {
  return {
    id,
    userName,
    email,
    role,
  };
}

function makeArchive(
  id: string,
  userName: string,
  reason: string | null,
  score: number
) {
  return {
    id,
    score,
    completedAt: '2026-04-07T11:00:00.000Z',
    archivedAt: id.endsWith('1')
      ? '2026-04-07T12:01:00.000Z'
      : id.endsWith('2')
        ? '2026-04-07T12:02:00.000Z'
        : '2026-04-07T12:03:00.000Z',
    reason,
    user: {
      id: `user-${id}`,
      userName,
    },
    quest: {
      id: `quest-${id}`,
      title: `Квест ${id}`,
    },
    archivedBy: {
      userName: 'admin',
    },
  };
}

async function seedSession(
  page: Page,
  session: typeof userSession | typeof adminSession,
  token: string
): Promise<void> {
  await page.addInitScript(
    ({ nextSession, nextToken }) => {
      localStorage.setItem('qa.token', nextToken);
      localStorage.setItem('qa.me', JSON.stringify(nextSession));
    },
    {
      nextSession: session,
      nextToken: token,
    }
  );
}

async function mockGraphQl(page: Page, handlers: GraphQlHandlers): Promise<void> {
  await page.route('**/api/graphql', async (route) => {
    const body = route.request().postDataJSON() as GraphQlBody;
    const operationName = body.operationName;

    if (!operationName || !(operationName in handlers)) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          errors: [
            {
              message: `Unhandled GraphQL operation: ${operationName ?? 'unknown'}`,
            },
          ],
        }),
      });
      return;
    }

    const data = handlers[operationName](body);

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data }),
    });
  });
}
