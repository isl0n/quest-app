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
  id: 'shell-user-1',
  email: 'user-shell@quest.app',
  userName: 'nav-user',
  role: 'USER',
} as const;

const adminSession = {
  id: 'shell-admin-1',
  email: 'admin-shell@quest.app',
  userName: 'nav-admin',
  role: 'ADMIN',
} as const;

test.describe('app shell navigation flow', () => {
  test('USER navigates through protected pages and logout clears session state', async ({
    page,
  }) => {
    const userQuestsRequests: GraphQlBody[] = [];
    const userProfileRequests: GraphQlBody[] = [];

    await seedSession(page, userSession, {
      'qa.view.quests': JSON.stringify({ pageSize: 10 }),
      'qa.view.profileResults': JSON.stringify({ take: 20 }),
    });

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      MyQuestTotalResults: (body) => {
        userProfileRequests.push(body);

        return {
          myQuestTotalResults: [],
        };
      },
      Quests: (body) => {
        userQuestsRequests.push(body);

        return {
          questsPage: {
            __typename: 'QuestPage',
            items: [],
            totalCount: 0,
          },
        };
      },
    });

    await page.goto('/profile');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' })
    ).toBeVisible();
    await expect(
      page.getByText('Ваши данные и результаты прохождений.')
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Пользователи', exact: true })
    ).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: 'Архив', exact: true })
    ).toHaveCount(0);

    await page.getByRole('link', { name: 'Квесты', exact: true }).click();

    await page.waitForURL('**/quests');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Квесты' })
    ).toBeVisible();
    await expect(page.getByText('Квесты не найдены')).toBeVisible();

    await page.getByRole('link', { name: 'Профиль', exact: true }).click();
    await page.waitForURL('**/profile');

    await page.getByRole('link', { name: 'Сменить пароль' }).click();

    await page.waitForURL('**/profile/password');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Смена пароля' })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Выйти' }).click();

    await page.waitForURL('**/login');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Вход' })
    ).toBeVisible();

    const sessionState = await page.evaluate(() => ({
      token: localStorage.getItem('qa.token'),
      me: localStorage.getItem('qa.me'),
      questsView: localStorage.getItem('qa.view.quests'),
      profileResultsView: localStorage.getItem('qa.view.profileResults'),
      usersView: localStorage.getItem('qa.view.users'),
      archiveView: localStorage.getItem('qa.view.archive'),
    }));

    expect(sessionState).toEqual({
      token: null,
      me: null,
      questsView: null,
      profileResultsView: null,
      usersView: null,
      archiveView: null,
    });

    expect(userProfileRequests.length).toBeGreaterThan(0);
    expect(userQuestsRequests).toHaveLength(1);
    expect(
      userProfileRequests[userProfileRequests.length - 1]?.variables?.['args']
    ).toMatchObject({
      take: 20,
    });
    expect(userQuestsRequests[0]?.variables?.['args']).toMatchObject({
      skip: 0,
      take: 10,
    });
  });

  test('ADMIN sees admin navigation and opens users and archive from the shell menu', async ({
    page,
  }) => {
    const adminQuestsRequests: GraphQlBody[] = [];
    const usersRequests: GraphQlBody[] = [];
    const archiveRequests: GraphQlBody[] = [];

    await seedSession(page, adminSession);

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      MyQuestTotalResults: () => ({
        myQuestTotalResults: [],
      }),
      Quests: (body) => {
        adminQuestsRequests.push(body);

        return {
          questsPage: {
            __typename: 'QuestPage',
            items: [],
            totalCount: 0,
          },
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
    });

    await page.goto('/profile');

    await expect(
      page.getByRole('link', { name: 'Пользователи', exact: true })
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Архив', exact: true })
    ).toBeVisible();

    await page.getByRole('link', { name: 'Квесты', exact: true }).click();
    await page.waitForURL('**/quests');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Квесты' })
    ).toBeVisible();

    await page
      .getByRole('link', { name: 'Пользователи', exact: true })
      .click();
    await page.waitForURL('**/users');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Пользователи' })
    ).toBeVisible();

    await page.getByRole('link', { name: 'Архив', exact: true }).click();
    await page.waitForURL('**/archive');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Архив' })
    ).toBeVisible();

    await page.locator('.app-shell-brand--nav').click();
    await page.waitForURL('**/profile');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' })
    ).toBeVisible();

    expect(adminQuestsRequests).toHaveLength(1);
    expect(usersRequests).toHaveLength(1);
    expect(archiveRequests).toHaveLength(1);
  });
});

async function seedSession(
  page: Page,
  session: typeof userSession | typeof adminSession,
  extras: Record<string, string> = {}
): Promise<void> {
  await page.addInitScript(
    ({ currentSession, currentExtras }) => {
      localStorage.setItem('qa.token', 'e2e-shell-token');
      localStorage.setItem('qa.me', JSON.stringify(currentSession));

      for (const [key, value] of Object.entries(currentExtras)) {
        localStorage.setItem(key, value);
      }
    },
    {
      currentSession: session,
      currentExtras: extras,
    }
  );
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
