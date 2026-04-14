import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => Record<string, unknown>
>;

type QuestListItem = {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  isDraft: boolean;
  author: {
    id: string;
    userName: string;
    email: string;
  };
  _count: {
    questions: number;
  };
};

type ManagedUser = {
  id: string;
  userName: string;
  email: string;
  role: 'ADMIN' | 'USER';
  _count: {
    results: number;
    archivedResults: number;
    authoredQuests: number;
  };
};

const adminSession = {
  id: 'admin-return-nav',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

const userSession = {
  id: 'user-return-nav',
  email: 'user@quest.app',
  userName: 'user',
  role: 'USER',
} as const;

const questSeed: QuestListItem[] = [
  {
    id: 'quest-return-1',
    title: 'Орбита Альфа',
    description: 'Первый квест для проверки возврата в список.',
    createdAt: '2026-04-08T14:01:00.000Z',
    isDraft: false,
    author: {
      id: 'author-return-1',
      userName: 'Ирина',
      email: 'irina@quest.app',
    },
    _count: { questions: 3 },
  },
  {
    id: 'quest-return-2',
    title: 'Орбита Бета',
    description: 'Второй квест для проверки сохранённых фильтров.',
    createdAt: '2026-04-08T14:02:00.000Z',
    isDraft: false,
    author: {
      id: 'author-return-2',
      userName: 'Роман',
      email: 'roman@quest.app',
    },
    _count: { questions: 2 },
  },
  {
    id: 'quest-return-3',
    title: 'Лунный курс',
    description: 'Контрольный квест вне фильтра.',
    createdAt: '2026-04-08T14:03:00.000Z',
    isDraft: false,
    author: {
      id: 'author-return-3',
      userName: 'Катя',
      email: 'kate@quest.app',
    },
    _count: { questions: 4 },
  },
];

test.describe('return navigation persistence flow', () => {
  test('ADMIN quests list keeps applied filter when returning from add and import pages', async ({
    page,
  }) => {
    const questsRequests: GraphQlBody[] = [];

    await seedSession(page, adminSession, 'e2e-return-nav-admin-quests');
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      Quests: (body) => {
        questsRequests.push(body);

        const args = body.variables?.['args'] as
          | {
              skip?: number;
              take?: number;
              orderBy?: Array<{ field?: 'CreatedAt' | 'Title'; direction?: 'asc' | 'desc' }>;
              filter?: { titleContains?: string };
            }
          | undefined;
        const titleContains = args?.filter?.titleContains?.trim().toLowerCase() ?? '';
        const filtered = questSeed.filter((quest) =>
          titleContains ? quest.title.toLowerCase().includes(titleContains) : true
        );

        return {
          questsPage: {
            __typename: 'QuestPage',
            items: filtered.map((quest) => ({
              __typename: 'Quest',
              id: quest.id,
              title: quest.title,
              description: quest.description,
              createdAt: quest.createdAt,
              isDraft: quest.isDraft,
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
            totalCount: filtered.length,
          },
        };
      },
    });

    await page.goto('/quests');

    await expect(page.locator('.qa-quests-list__card')).toHaveCount(3);
    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page.getByRole('textbox', { name: 'Поиск по названию' }).fill('  орбита  ');
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-quests-list__card')).toHaveCount(2);

    await page.getByRole('link', { name: 'Добавить' }).click();
    await expect(page).toHaveURL(/\/quests\/add$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Новый квест' })).toBeVisible();
    await page.getByRole('link', { name: 'К списку' }).click();

    await expect(page).toHaveURL(/\/quests$/);
    await expect(page.locator('.qa-quests-list__card')).toHaveCount(2);
    await expect.poll(() => questsRequests.length).toBe(3);

    expect(questsRequests[2]?.variables?.['args']).toEqual({
      skip: 0,
      take: 6,
      orderBy: [{ field: 'CreatedAt', direction: 'desc' }],
      filter: {
        titleContains: 'орбита',
      },
    });

    await page.getByRole('link', { name: 'Импорт' }).click();
    await expect(page).toHaveURL(/\/quests\/import$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Импорт квестов' })).toBeVisible();
    await page.getByRole('link', { name: 'К списку' }).click();

    await expect(page).toHaveURL(/\/quests$/);
    await expect(page.locator('.qa-quests-list__card')).toHaveCount(2);
    await expect.poll(() => questsRequests.length).toBe(4);

    expect(questsRequests[3]?.variables?.['args']).toEqual({
      skip: 0,
      take: 6,
      orderBy: [{ field: 'CreatedAt', direction: 'desc' }],
      filter: {
        titleContains: 'орбита',
      },
    });
  });

  test('ADMIN users list keeps applied filter when returning from add and user-card pages', async ({
    page,
  }) => {
    const usersRequests: GraphQlBody[] = [];

    const managedUsers: ManagedUser[] = [
      {
        id: 'user-return-1',
        userName: 'Космо Роман',
        email: 'roman@quest.app',
        role: 'USER',
        _count: {
          results: 1,
          archivedResults: 0,
          authoredQuests: 0,
        },
      },
      {
        id: 'user-return-2',
        userName: 'Космо Ирина',
        email: 'irina@quest.app',
        role: 'USER',
        _count: {
          results: 2,
          archivedResults: 1,
          authoredQuests: 0,
        },
      },
      {
        id: 'user-return-3',
        userName: 'Админ',
        email: 'admin2@quest.app',
        role: 'ADMIN',
        _count: {
          results: 0,
          archivedResults: 0,
          authoredQuests: 1,
        },
      },
    ];

    await seedSession(page, adminSession, 'e2e-return-nav-admin-users');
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
              skip?: number;
              take?: number;
              orderBy?: Array<{ field?: 'UserName'; direction?: 'asc' | 'desc' }>;
              filter?: { userNameContains?: string; role?: 'ADMIN' | 'USER' };
            }
          | undefined;
        const userNameContains = args?.filter?.userNameContains?.trim().toLowerCase() ?? '';
        const role = args?.filter?.role ?? null;
        const filtered = managedUsers.filter((user) => {
          if (userNameContains && !user.userName.toLowerCase().includes(userNameContains)) {
            return false;
          }

          if (role && user.role !== role) {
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
      User: (body) => {
        const id = body.variables?.['id'] as string | undefined;
        const user = managedUsers.find((item) => item.id === id) ?? managedUsers[0];

        return {
          user: {
            __typename: 'User',
            id: user.id,
            userName: user.userName,
            email: user.email,
            role: user.role,
            _count: {
              __typename: 'UserCount',
              results: user._count.results,
              archivedResults: user._count.archivedResults,
              authoredQuests: user._count.authoredQuests,
            },
          },
        };
      },
      UserActiveResultsPage: () => ({
        questResultsPage: {
          __typename: 'QuestResultPage',
          items: [],
          totalCount: 0,
        },
      }),
    });

    await page.goto('/users');

    await expect(page.locator('.qa-users__user-card')).toHaveCount(3);
    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page.getByRole('textbox', { name: 'Имя пользователя' }).fill('  космо  ');
    await page.getByRole('combobox', { name: 'Роль' }).selectOption({
      label: 'Только пользователи',
    });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-users__user-card')).toHaveCount(2);

    await page.getByRole('link', { name: 'Добавить' }).click();
    await expect(page).toHaveURL(/\/users\/add$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Новый пользователь' })
    ).toBeVisible();
    await page.getByRole('link', { name: 'К списку' }).click();

    await expect(page).toHaveURL(/\/users$/);
    await expect(page.locator('.qa-users__user-card')).toHaveCount(2);
    await expect.poll(() => usersRequests.length).toBe(3);

    expect(usersRequests[2]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'UserName', direction: 'asc' }],
      filter: {
        userNameContains: 'космо',
        role: 'USER',
      },
    });

    await page
      .locator('.qa-users__user-card')
      .first()
      .getByRole('link', { name: 'Открыть страницу пользователя' })
      .click();
    await expect(page).toHaveURL(/\/users\/user-return-1$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Космо Роман' })
    ).toBeVisible();
    await page.getByRole('link', { name: 'К списку' }).click();

    await expect(page).toHaveURL(/\/users$/);
    await expect(page.locator('.qa-users__user-card')).toHaveCount(2);
    await expect.poll(() => usersRequests.length).toBe(4);

    expect(usersRequests[3]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'UserName', direction: 'asc' }],
      filter: {
        userNameContains: 'космо',
        role: 'USER',
      },
    });
  });

  test('USER quests list keeps applied filter when returning from a quest card via the explicit back action', async ({
    page,
  }) => {
    const questsRequests: GraphQlBody[] = [];

    await seedSession(page, userSession, 'e2e-return-nav-user-quests');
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
              skip?: number;
              take?: number;
              orderBy?: Array<{ field?: 'CreatedAt' | 'Title'; direction?: 'asc' | 'desc' }>;
              filter?: { titleContains?: string };
            }
          | undefined;
        const titleContains = args?.filter?.titleContains?.trim().toLowerCase() ?? '';
        const filtered = questSeed.filter((quest) =>
          titleContains ? quest.title.toLowerCase().includes(titleContains) : true
        );

        return {
          questsPage: {
            __typename: 'QuestPage',
            items: filtered.map((quest) => ({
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
            totalCount: filtered.length,
          },
        };
      },
      Quest: (body) => {
        const id = body.variables?.['id'] as string | undefined;
        const quest = questSeed.find((item) => item.id === id) ?? questSeed[0];

        return {
          quest: {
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
              email: quest.author.email,
            },
            _count: {
              __typename: 'QuestCountOutputType',
              questions: quest._count.questions,
            },
          },
        };
      },
      QuestPassStatus: (body) => ({
        questPassStatus: {
          __typename: 'QuestPassStatusDto',
          questId: (body.variables?.['id'] as string | undefined) ?? 'quest-missing',
          canStart: true,
          status: 'AVAILABLE',
          persistedOnComplete: true,
          existingResultId: null,
        },
      }),
      MyQuestResultsForQuestCard: () => ({
        myQuestTotalResults: [],
      }),
    });

    await page.goto('/quests');

    await expect(page.locator('.qa-quests-list__card')).toHaveCount(3);
    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page.getByRole('textbox', { name: 'Поиск по названию' }).fill('  орбита  ');
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-quests-list__card')).toHaveCount(2);

    await page
      .locator('.qa-quests-list__card')
      .first()
      .getByRole('link')
      .click();
    await expect(page).toHaveURL(/\/quests\/quest-return-1$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Орбита Альфа' })
    ).toBeVisible();

    await page.getByRole('link', { name: 'Вернуться к списку квестов' }).click();

    await expect(page).toHaveURL(/\/quests$/);
    await expect(page.locator('.qa-quests-list__card')).toHaveCount(2);
    await expect.poll(() => questsRequests.length).toBe(3);

    expect(questsRequests[2]?.variables?.['args']).toEqual({
      skip: 0,
      take: 6,
      orderBy: [{ field: 'CreatedAt', direction: 'desc' }],
      filter: {
        titleContains: 'орбита',
      },
    });
  });
});

async function seedSession(
  page: Page,
  session: typeof adminSession | typeof userSession,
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
