import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => Record<string, unknown>
>;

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

type ActiveResult = {
  id: string;
  completedAt: string;
  score: number;
  questId: string;
  quest: {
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
};

const adminSession = {
  id: 'admin-user-browser',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

const usersSeed: ManagedUser[] = [
  {
    id: 'user-707',
    userName: 'Ярослав',
    email: 'yaroslav@quest.app',
    role: 'USER',
    _count: { results: 0, archivedResults: 1, authoredQuests: 0 },
  },
  {
    id: 'user-706',
    userName: 'Эксперт',
    email: 'expert@quest.app',
    role: 'ADMIN',
    _count: { results: 0, archivedResults: 0, authoredQuests: 2 },
  },
  {
    id: 'user-705',
    userName: 'Спутник',
    email: 'sputnik@quest.app',
    role: 'USER',
    _count: { results: 6, archivedResults: 2, authoredQuests: 0 },
  },
  {
    id: 'user-704',
    userName: 'Роман',
    email: 'roman@quest.app',
    role: 'USER',
    _count: { results: 1, archivedResults: 0, authoredQuests: 0 },
  },
  {
    id: 'user-703',
    userName: 'Павел',
    email: 'pavel@quest.app',
    role: 'USER',
    _count: { results: 0, archivedResults: 0, authoredQuests: 0 },
  },
  {
    id: 'user-702',
    userName: 'Марина',
    email: 'marina@quest.app',
    role: 'USER',
    _count: { results: 0, archivedResults: 0, authoredQuests: 0 },
  },
  {
    id: 'user-701',
    userName: 'Алиса',
    email: 'alice@quest.app',
    role: 'ADMIN',
    _count: { results: 0, archivedResults: 0, authoredQuests: 3 },
  },
];

const activeResultsSeed: ActiveResult[] = [
  {
    id: 'result-806',
    completedAt: '2026-04-06T15:06:00.000Z',
    score: 10,
    questId: 'quest-906',
    quest: {
      id: 'quest-906',
      title: 'Орбита шесть',
      description: 'Последний квест в списке результатов.',
      createdAt: '2026-04-02T10:06:00.000Z',
      isDraft: false,
      author: {
        id: 'author-6',
        userName: 'Катя',
        email: 'katya@quest.app',
      },
      _count: { questions: 6 },
    },
  },
  {
    id: 'result-805',
    completedAt: '2026-04-06T15:05:00.000Z',
    score: 9,
    questId: 'quest-905',
    quest: {
      id: 'quest-905',
      title: 'Орбита пять',
      description: 'Пятый квест в списке результатов.',
      createdAt: '2026-04-02T10:05:00.000Z',
      isDraft: false,
      author: {
        id: 'author-5',
        userName: 'Лена',
        email: 'lena@quest.app',
      },
      _count: { questions: 5 },
    },
  },
  {
    id: 'result-804',
    completedAt: '2026-04-06T15:04:00.000Z',
    score: 8,
    questId: 'quest-904',
    quest: {
      id: 'quest-904',
      title: 'Орбита четыре',
      description: 'Четвёртый квест в списке результатов.',
      createdAt: '2026-04-02T10:04:00.000Z',
      isDraft: false,
      author: {
        id: 'author-4',
        userName: 'Игорь',
        email: 'igor@quest.app',
      },
      _count: { questions: 4 },
    },
  },
  {
    id: 'result-803',
    completedAt: '2026-04-06T15:03:00.000Z',
    score: 7,
    questId: 'quest-903',
    quest: {
      id: 'quest-903',
      title: 'Орбита три',
      description: 'Третий квест в списке результатов.',
      createdAt: '2026-04-02T10:03:00.000Z',
      isDraft: false,
      author: {
        id: 'author-3',
        userName: 'Олег',
        email: 'oleg@quest.app',
      },
      _count: { questions: 3 },
    },
  },
  {
    id: 'result-802',
    completedAt: '2026-04-06T15:02:00.000Z',
    score: 6,
    questId: 'quest-902',
    quest: {
      id: 'quest-902',
      title: 'Орбита два',
      description: 'Второй квест в списке результатов.',
      createdAt: '2026-04-02T10:02:00.000Z',
      isDraft: false,
      author: {
        id: 'author-2',
        userName: 'Марк',
        email: 'mark@quest.app',
      },
      _count: { questions: 2 },
    },
  },
  {
    id: 'result-801',
    completedAt: '2026-04-06T15:01:00.000Z',
    score: 5,
    questId: 'quest-901',
    quest: {
      id: 'quest-901',
      title: 'Орбита один',
      description: 'Первый квест в списке результатов.',
      createdAt: '2026-04-02T10:01:00.000Z',
      isDraft: false,
      author: {
        id: 'author-1',
        userName: 'Нина',
        email: 'nina@quest.app',
      },
      _count: { questions: 1 },
    },
  },
];

test.describe('admin user browser flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
  });

  test('ADMIN paginates filtered users, browses active results, and opens a linked quest', async ({
    page,
  }) => {
    const usersRequests: GraphQlBody[] = [];
    const userResultsRequests: GraphQlBody[] = [];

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
              orderBy?: Array<{
                field?: 'UserName' | 'Email' | 'Role' | 'Id';
                direction?: 'asc' | 'desc';
              }>;
              filter?: {
                userNameContains?: string;
                emailContains?: string;
                role?: 'ADMIN' | 'USER';
              };
            }
          | undefined;
        const skip = typeof args?.skip === 'number' ? args.skip : 0;
        const take = typeof args?.take === 'number' ? args.take : 5;
        const orderField = args?.orderBy?.[0]?.field ?? 'UserName';
        const orderDirection = args?.orderBy?.[0]?.direction ?? 'asc';
        const userNameContains =
          args?.filter?.userNameContains?.trim().toLowerCase() ?? '';
        const emailContains =
          args?.filter?.emailContains?.trim().toLowerCase() ?? '';
        const role = args?.filter?.role ?? null;

        const filtered = usersSeed.filter((user) => {
          if (
            userNameContains &&
            !user.userName.toLowerCase().includes(userNameContains)
          ) {
            return false;
          }

          if (
            emailContains &&
            !user.email.toLowerCase().includes(emailContains)
          ) {
            return false;
          }

          if (role && user.role !== role) {
            return false;
          }

          return true;
        });

        const sorted = [...filtered].sort((left, right) => {
          const direction = orderDirection === 'asc' ? 1 : -1;

          switch (orderField) {
            case 'Email':
              return left.email.localeCompare(right.email, 'ru') * direction;
            case 'Role':
              return left.role.localeCompare(right.role, 'ru') * direction;
            case 'Id':
              return left.id.localeCompare(right.id, 'ru') * direction;
            default:
              return (
                left.userName.localeCompare(right.userName, 'ru') * direction
              );
          }
        });

        const items = sorted.slice(skip, skip + take);

        return {
          usersPage: {
            __typename: 'UserPage',
            items: items.map((user) => ({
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
        const userId = body.variables?.['id'] as string | undefined;
        const user =
          usersSeed.find((item) => item.id === userId) ?? usersSeed[0];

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
      UserActiveResultsPage: (body) => {
        userResultsRequests.push(body);

        const args = body.variables?.['args'] as
          | {
              skip?: number;
              take?: number;
              filter?: { userId?: string };
            }
          | undefined;
        const skip = typeof args?.skip === 'number' ? args.skip : 0;
        const take = typeof args?.take === 'number' ? args.take : 5;
        const userId = args?.filter?.userId ?? null;
        const source = userId === 'user-705' ? activeResultsSeed : [];
        const items = source.slice(skip, skip + take);

        return {
          questResultsPage: {
            __typename: 'QuestResultPage',
            items: items.map((result) => ({
              __typename: 'QuestResult',
              id: result.id,
              completedAt: result.completedAt,
              score: result.score,
              questId: result.questId,
              quest: {
                __typename: 'Quest',
                title: result.quest.title,
              },
            })),
            totalCount: source.length,
          },
        };
      },
      Quest: (body) => {
        const questId = body.variables?.['id'] as string | undefined;
        const quest =
          activeResultsSeed.find((item) => item.questId === questId)?.quest ??
          activeResultsSeed[0].quest;

        return {
          quest: {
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
          questId:
            (body.variables?.['id'] as string | undefined) ?? 'quest-missing',
          canStart: true,
          status: 'AVAILABLE',
          persistedOnComplete: true,
          existingResultId: null,
        },
      }),
      QuestCardResultsPage: () => ({
        questResultsPage: {
          __typename: 'QuestResultPage',
          items: [],
          totalCount: 0,
        },
      }),
    });

    await page.goto('/users');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Пользователи' })
    ).toBeVisible();
    await expect(page.locator('.qa-users__user-card')).toHaveCount(5);
    await expect(page.getByText('1–5 из 7')).toBeVisible();

    await page.getByRole('button', { name: 'Следующая страница' }).click();
    await expect(page.locator('.qa-users__user-card')).toHaveCount(2);
    await expect(page.getByText('6–7 из 7')).toBeVisible();

    await page
      .locator('.qa-users__paginator .mat-mdc-paginator-touch-target')
      .click();
    await page.getByRole('option', { name: '10' }).click();
    await expect(page.locator('.qa-users__user-card')).toHaveCount(7);
    await expect(page.getByText('1–7 из 7')).toBeVisible();

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page
      .getByRole('textbox', { name: 'Имя пользователя' })
      .fill('  Спут  ');
    await page.getByRole('combobox', { name: 'Роль' }).selectOption({
      label: 'Только пользователи',
    });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-users__user-card')).toHaveCount(1);
    const userRow = page.locator('.qa-users__user-card').first();
    await expect(userRow).toContainText('Спутник');
    await expect(userRow).toContainText('sputnik@quest.app');

    await userRow
      .getByRole('link', { name: 'Открыть страницу пользователя' })
      .click();

    await page.waitForURL('**/users/user-705');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Спутник' })
    ).toBeVisible();
    await expect(page.locator('.qa-result-card')).toHaveCount(5);
    await expect(page.getByText('1–5 из 6')).toBeVisible();

    await page.getByRole('button', { name: 'Следующая страница' }).click();
    await expect(page.locator('.qa-result-card')).toHaveCount(1);
    await expect(page.getByText('6–6 из 6')).toBeVisible();
    await expect(page.getByText('Орбита один')).toBeVisible();

    await page
      .locator('.qa-user-card__paginator .mat-mdc-paginator-touch-target')
      .click();
    await page.getByRole('option', { name: '10' }).click();
    await expect(page.locator('.qa-result-card')).toHaveCount(6);
    await expect(page.getByText('1–6 из 6')).toBeVisible();

    await page
      .locator('.qa-result-card')
      .first()
      .getByRole('link', { name: 'Открыть квест' })
      .click();

    await page.waitForURL('**/quests/quest-906');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Орбита шесть' })
    ).toBeVisible();

    expect(usersRequests[0]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'UserName', direction: 'asc' }],
    });
    expect(usersRequests[1]?.variables?.['args']).toEqual({
      skip: 5,
      take: 5,
      orderBy: [{ field: 'UserName', direction: 'asc' }],
    });
    expect(usersRequests[2]?.variables?.['args']).toEqual({
      skip: 0,
      take: 10,
      orderBy: [{ field: 'UserName', direction: 'asc' }],
    });
    expect(usersRequests[3]?.variables?.['args']).toEqual({
      skip: 0,
      take: 10,
      orderBy: [{ field: 'UserName', direction: 'asc' }],
      filter: {
        userNameContains: 'Спут',
        role: 'USER',
      },
    });

    expect(userResultsRequests[0]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [
        { field: 'CompletedAt', direction: 'desc' },
        { field: 'Score', direction: 'desc' },
        { field: 'Id', direction: 'desc' },
      ],
      filter: {
        userId: 'user-705',
      },
    });
    expect(userResultsRequests[1]?.variables?.['args']).toEqual({
      skip: 5,
      take: 5,
      orderBy: [
        { field: 'CompletedAt', direction: 'desc' },
        { field: 'Score', direction: 'desc' },
        { field: 'Id', direction: 'desc' },
      ],
      filter: {
        userId: 'user-705',
      },
    });
    expect(userResultsRequests[2]?.variables?.['args']).toEqual({
      skip: 0,
      take: 10,
      orderBy: [
        { field: 'CompletedAt', direction: 'desc' },
        { field: 'Score', direction: 'desc' },
        { field: 'Id', direction: 'desc' },
      ],
      filter: {
        userId: 'user-705',
      },
    });
  });

  test('ADMIN gets users empty state and can reset filters back to the default list', async ({
    page,
  }) => {
    const usersRequests: GraphQlBody[] = [];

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
              filter?: {
                userNameContains?: string;
                role?: 'ADMIN' | 'USER';
              };
            }
          | undefined;
        const userNameContains =
          args?.filter?.userNameContains?.trim().toLowerCase() ?? '';
        const role = args?.filter?.role ?? null;

        const filtered = usersSeed.filter((user) => {
          if (
            userNameContains &&
            !user.userName.toLowerCase().includes(userNameContains)
          ) {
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
            items: filtered.slice(0, 5).map((user) => ({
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

    await expect(page.locator('.qa-users__user-card')).toHaveCount(5);

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page
      .getByRole('textbox', { name: 'Имя пользователя' })
      .fill('несуществующий пользователь');
    await page.getByRole('combobox', { name: 'Роль' }).selectOption({
      label: 'Только пользователи',
    });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.getByText('Ничего не найдено')).toBeVisible();
    await expect(
      page.getByText('Попробуйте изменить фильтры или сбросить параметры отображения.')
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Добавить пользователя' })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Сбросить фильтры' }).click();

    await expect(page.locator('.qa-users__user-card')).toHaveCount(5);
    await expect(page.getByText('1–5 из 7')).toBeVisible();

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
        userNameContains: 'несуществующий пользователь',
        role: 'USER',
      },
    });
    expect(usersRequests[2]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'UserName', direction: 'asc' }],
    });
  });
});

async function seedAdminSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-admin-user-browser-token');
    localStorage.setItem('qa.me', JSON.stringify(session));
  }, adminSession);
}

async function mockGraphQl(
  page: Page,
  handlers: GraphQlHandlers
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
