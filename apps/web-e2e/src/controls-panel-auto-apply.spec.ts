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
  id: 'user-controls-auto-apply',
  email: 'user@quest.app',
  userName: 'user',
  role: 'USER',
} as const;

const adminSession = {
  id: 'admin-controls-auto-apply',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

test.describe('controls panel auto-apply flow', () => {
  test('USER quests filters are auto-applied when the controls panel collapses', async ({
    page,
  }) => {
    const questsRequests: GraphQlBody[] = [];
    const quests = [
      makeQuest('quest-auto-1', 'Маршрут Альфа', '2026-04-07T10:01:00.000Z'),
      makeQuest('quest-auto-2', 'Маршрут Зета', '2026-04-07T10:02:00.000Z'),
      makeQuest('quest-auto-3', 'Лунный курс', '2026-04-07T10:03:00.000Z'),
    ];

    await seedSession(page, userSession, 'e2e-controls-auto-user-quests');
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
          titleContains ? item.title.toLowerCase().includes(titleContains) : true,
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
    await page
      .getByRole('textbox', { name: 'Поиск по названию' })
      .fill('  маршрут  ');
    await page.getByRole('combobox', { name: 'Сортировка' }).selectOption({
      label: 'По названию: Я → А',
    });
    await page
      .getByRole('button', { name: 'Применить и свернуть' })
      .last()
      .click();

    await expect(page.locator('.qa-quests-list__card')).toHaveCount(2);
    const titles = (
      await page.locator('.qa-quests-list__card h2').allTextContents()
    ).map((title) => title.trim());
    expect(titles).toEqual(['Маршрут Зета', 'Маршрут Альфа']);

    expect(questsRequests[0]?.variables?.['args']).toEqual({
      skip: 0,
      take: 6,
      orderBy: [{ field: 'CreatedAt', direction: 'desc' }],
    });
    expect(questsRequests[1]?.variables?.['args']).toEqual({
      skip: 0,
      take: 6,
      orderBy: [{ field: 'Title', direction: 'desc' }],
      filter: {
        titleContains: 'маршрут',
      },
    });
  });

  test('USER profile quest filter is auto-applied when the controls panel collapses', async ({
    page,
  }) => {
    const resultsRequests: GraphQlBody[] = [];
    const results = [
      makeProfileResult('profile-result-1', 'quest-a', 'Альфа маршрут', 8),
      makeProfileResult('profile-result-2', 'quest-b', 'Бета орбита', 6),
      makeProfileResult('profile-result-3', 'quest-b', 'Бета орбита', 9),
      makeProfileResult('profile-result-4', 'quest-c', 'Гамма протокол', 7),
    ];

    await seedSession(page, userSession, 'e2e-controls-auto-user-profile');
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
        const filtered = results.filter((item) =>
          questId ? item.questId === questId : true,
        );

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
    await page
      .getByRole('button', { name: 'Применить и свернуть' })
      .last()
      .click();

    await expect(page.locator('.qa-result-card')).toHaveCount(2);
    await expect(page.locator('.qa-result-card__title')).toHaveText([
      'Бета орбита',
      'Бета орбита',
    ]);

    expect(resultsRequests[0]?.variables?.['args']).toEqual({ take: 10 });
    expect(resultsRequests[1]?.variables?.['args']).toEqual({
      take: 10,
      questId: 'quest-b',
    });
  });

  test('ADMIN users filters are auto-applied when the controls panel collapses', async ({
    page,
  }) => {
    const usersRequests: GraphQlBody[] = [];
    const users = [
      makeUser('user-auto-1', 'Спутник', 'sputnik@quest.app', 'USER'),
      makeUser('user-auto-2', 'Спутница', 'sputnika@quest.app', 'USER'),
      makeUser('user-auto-3', 'Админ', 'admin2@quest.app', 'ADMIN'),
    ];

    await seedSession(page, adminSession, 'e2e-controls-auto-admin-users');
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
          if (
            userNameContains &&
            !item.userName.toLowerCase().includes(userNameContains)
          ) {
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
    await page
      .getByRole('textbox', { name: 'Имя пользователя' })
      .fill('  спут  ');
    await page.getByRole('combobox', { name: 'Роль' }).selectOption({
      label: 'Только пользователи',
    });
    await page
      .getByRole('button', { name: 'Применить и свернуть' })
      .last()
      .click();

    await expect(page.locator('.qa-users__user-card')).toHaveCount(2);
    await expect(page.getByText('Спутник')).toBeVisible();
    await expect(page.getByText('Спутница')).toBeVisible();
    await expect(page.getByText('Админ')).toHaveCount(0);

    expect(usersRequests[0]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'UserName', direction: 'asc' }],
    });
    expect(usersRequests[1]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'UserName', direction: 'asc' }],
      filter: {
        userNameContains: 'спут',
        role: 'USER',
      },
    });
  });

  test('ADMIN archive filters are auto-applied when the controls panel collapses', async ({
    page,
  }) => {
    const archiveRequests: GraphQlBody[] = [];
    const archiveItems = [
      makeArchive('archive-auto-1', 'Роман', 'дубликат', 6),
      makeArchive('archive-auto-2', 'Роман', 'архив по сроку', 8),
      makeArchive('archive-auto-3', 'Ирина', 'дубликат', 9),
    ];

    await seedSession(page, adminSession, 'e2e-controls-auto-admin-archive');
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
    await page
      .getByRole('textbox', { name: 'Имя пользователя' })
      .fill('  роман  ');
    await page
      .getByRole('textbox', { name: 'Причина содержит' })
      .fill('дубликат');
    await page.getByRole('combobox', { name: 'Сортировка' }).selectOption({
      label: 'По баллам: меньше → больше',
    });
    await page
      .getByRole('button', { name: 'Применить и свернуть' })
      .last()
      .click();

    const archiveCard = page.locator('.qa-archive__item-card').first();
    await expect(page.locator('.qa-archive__item-card')).toHaveCount(1);
    await expect(archiveCard.getByRole('link', { name: 'Роман' })).toBeVisible();
    await expect(archiveCard.getByText('Причина: дубликат')).toBeVisible();

    expect(archiveRequests[0]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'ArchivedAt', direction: 'desc' }],
    });
    expect(archiveRequests[1]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'Score', direction: 'asc' }],
      filter: {
        userNameContains: 'роман',
        reasonContains: 'дубликат',
      },
    });
  });
});

function makeQuest(id: string, title: string, createdAt: string) {
  return {
    id,
    title,
    description: `Описание для ${title}.`,
    createdAt,
    author: {
      id: 'author-auto',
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
  score: number,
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
  role: 'ADMIN' | 'USER',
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
  score: number,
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
  token: string,
): Promise<void> {
  await page.addInitScript(
    ({ nextSession, nextToken }) => {
      localStorage.setItem('qa.token', nextToken);
      localStorage.setItem('qa.me', JSON.stringify(nextSession));
    },
    {
      nextSession: session,
      nextToken: token,
    },
  );
}

async function mockGraphQl(
  page: Page,
  handlers: GraphQlHandlers,
): Promise<void> {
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
