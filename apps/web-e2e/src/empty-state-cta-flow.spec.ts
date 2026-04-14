import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => Record<string, unknown>
>;

const adminSession = {
  id: 'admin-empty-state-cta',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

const userSession = {
  id: 'user-empty-state-cta',
  email: 'user@quest.app',
  userName: 'user',
  role: 'USER',
} as const;

test.describe('empty state CTA flow', () => {
  test('ADMIN quests empty state opens import and create routes from recovery actions', async ({
    page,
  }) => {
    const questsRequests: GraphQlBody[] = [];

    await seedSession(page, adminSession, 'e2e-empty-state-admin-quests');
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      Quests: (body) => {
        questsRequests.push(body);

        return {
          questsPage: {
            __typename: 'QuestPage',
            items: [],
            totalCount: 0,
          },
        };
      },
    });

    await page.goto('/quests');

    await expect(page.getByText('Квесты не найдены')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Импортировать' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Добавить квест' })).toBeVisible();

    await page.getByRole('link', { name: 'Импортировать' }).click();
    await expect(page).toHaveURL(/\/quests\/import$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Импорт квестов' })
    ).toBeVisible();

    await page.goto('/quests');
    await expect(page.getByText('Квесты не найдены')).toBeVisible();

    await page.getByRole('link', { name: 'Добавить квест' }).click();
    await expect(page).toHaveURL(/\/quests\/add$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Новый квест' })
    ).toBeVisible();

    expect(questsRequests).toHaveLength(2);
    expect(questsRequests[0]?.variables?.['args']).toEqual({
      skip: 0,
      take: 6,
      orderBy: [{ field: 'CreatedAt', direction: 'desc' }],
    });
  });

  test('ADMIN users empty state opens create-user route from recovery action', async ({
    page,
  }) => {
    const usersRequests: GraphQlBody[] = [];

    await seedSession(page, adminSession, 'e2e-empty-state-admin-users');
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      Users: (body) => {
        usersRequests.push(body);

        return {
          usersPage: {
            __typename: 'UserPage',
            items: [],
            totalCount: 0,
          },
        };
      },
    });

    await page.goto('/users');

    await expect(page.getByText('Ничего не найдено')).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Добавить пользователя' })
    ).toBeVisible();

    await page.getByRole('link', { name: 'Добавить пользователя' }).click();
    await expect(page).toHaveURL(/\/users\/add$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Новый пользователь' })
    ).toBeVisible();

    expect(usersRequests).toHaveLength(1);
    expect(usersRequests[0]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'UserName', direction: 'asc' }],
    });
  });

  test('USER profile empty state opens quests catalogue from recovery action', async ({
    page,
  }) => {
    const resultsRequests: GraphQlBody[] = [];
    const questsRequests: GraphQlBody[] = [];

    await seedSession(page, userSession, 'e2e-empty-state-user-profile');
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      MyQuestTotalResults: (body) => {
        resultsRequests.push(body);

        return {
          myQuestTotalResults: [],
        };
      },
      Quests: (body) => {
        questsRequests.push(body);

        return {
          questsPage: {
            __typename: 'QuestPage',
            items: [
              {
                __typename: 'Quest',
                id: 'quest-empty-state-1',
                title: 'Возврат в каталог',
                description: 'Квест для проверки CTA из пустого профиля.',
                createdAt: '2026-04-08T12:00:00.000Z',
                isDraft: false,
                author: {
                  __typename: 'User',
                  id: 'author-empty-state-1',
                  userName: 'Автор',
                },
                _count: {
                  __typename: 'QuestCountOutputType',
                  questions: 2,
                },
              },
            ],
            totalCount: 1,
          },
        };
      },
    });

    await page.goto('/profile');

    await expect(page.getByText('Результатов пока нет')).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Перейти к квестам' })
    ).toBeVisible();

    await page.getByRole('link', { name: 'Перейти к квестам' }).click();
    await expect(page).toHaveURL(/\/quests$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Квесты' })
    ).toBeVisible();
    await expect(page.locator('.qa-quests-list__card')).toHaveCount(1);
    await expect(page.getByText('Возврат в каталог')).toBeVisible();

    expect(resultsRequests).toHaveLength(1);
    expect(resultsRequests[0]?.variables?.['args']).toEqual({ take: 10 });
    expect(questsRequests[0]?.variables?.['args']).toEqual({
      skip: 0,
      take: 6,
      orderBy: [{ field: 'CreatedAt', direction: 'desc' }],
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
