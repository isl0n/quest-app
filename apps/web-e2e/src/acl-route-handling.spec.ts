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
  id: 'acl-user-1',
  email: 'acl-user@quest.app',
  userName: 'acl-player',
  role: 'USER',
} as const;

test.describe('ACL route handling flow', () => {
  test('USER is redirected from admin-only routes back to profile without loading admin data', async ({
    page,
  }) => {
    const userRequests: GraphQlBody[] = [];
    const usersRequests: GraphQlBody[] = [];
    const archiveRequests: GraphQlBody[] = [];
    const questRequests: GraphQlBody[] = [];

    await seedUserSession(page);

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      MyQuestTotalResults: (body) => {
        userRequests.push(body);

        return {
          myQuestTotalResults: [],
        };
      },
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
      QuestResultArchives: (body) => {
        archiveRequests.push(body);

        return {
          questResultArchivesPage: {
            __typename: 'QuestResultArchivePage',
            items: [],
            totalCount: 0,
          },
        };
      },
      User: (body) => {
        usersRequests.push(body);

        return {
          user: null,
        };
      },
      Quest: (body) => {
        questRequests.push(body);

        return {
          quest: null,
        };
      },
    });

    const adminRoutes = [
      '/users',
      '/users/add',
      '/users/user-404',
      '/users/user-404/edit',
      '/archive',
      '/quests/add',
      '/quests/import',
      '/quests/quest-404/edit',
    ] as const;

    for (const route of adminRoutes) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page).toHaveURL(/\/profile$/);
      await expect(
        page.getByRole('heading', { level: 1, name: 'Профиль' })
      ).toBeVisible();
    }

    expect(userRequests.length).toBeGreaterThan(0);
    expect(usersRequests).toHaveLength(0);
    expect(archiveRequests).toHaveLength(0);
    expect(questRequests).toHaveLength(0);
  });

  test('guest is redirected to login with returnUrl for admin-only deep links', async ({
    page,
  }) => {
    await page.goto('/users/add', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/login\?returnUrl=%2Fusers%2Fadd$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Вход' })
    ).toBeVisible();

    await page.goto('/quests/import', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/login\?returnUrl=%2Fquests%2Fimport$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Вход' })
    ).toBeVisible();
  });

  test('guest sees not-found page and returns to login from the 404 action', async ({
    page,
  }) => {
    await page.goto('/route-does-not-exist', {
      waitUntil: 'domcontentloaded',
    });

    await expect(page.getByText('404 — Страница не найдена')).toBeVisible();
    await expect(
      page.getByText('Страница, которую вы запросили, не существует.')
    ).toBeVisible();

    await page.getByRole('link', { name: 'На главную' }).click();

    await expect(page).toHaveURL(/\/login(?:\?.*)?$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Вход' })
    ).toBeVisible();
  });

  test('authenticated user sees not-found page and the home action returns to profile', async ({
    page,
  }) => {
    await seedUserSession(page);

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      MyQuestTotalResults: () => ({
        myQuestTotalResults: [],
      }),
    });

    await page.goto('/route-does-not-exist-auth', {
      waitUntil: 'domcontentloaded',
    });

    await expect(page.getByText('404 — Страница не найдена')).toBeVisible();

    await page.getByRole('link', { name: 'На главную' }).click();

    await expect(page).toHaveURL(/\/profile$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' })
    ).toBeVisible();
  });
});

async function seedUserSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-acl-user-token');
    localStorage.setItem('qa.me', JSON.stringify(session));
  }, userSession);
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
