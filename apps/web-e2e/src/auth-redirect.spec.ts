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
  id: 'user-1',
  email: 'user@quest.app',
  userName: 'player-one',
  role: 'USER',
} as const;

test.describe('auth redirects', () => {
  test('guest is redirected to login and returns to protected route after successful login', async ({
    page,
  }) => {
    const loginRequests: GraphQlBody[] = [];

    await mockGraphQl(page, {
      Login: (body) => {
        loginRequests.push(body);

        return {
          login: {
            __typename: 'AuthPayload',
            accessToken: 'e2e-user-token',
          },
        };
      },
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

    await page.goto('/profile');

    await page.waitForURL('**/login?returnUrl=%2Fprofile');
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Вход',
      }),
    ).toBeVisible();

    await page.getByLabel('Email').fill(userSession.email);
    await page
      .locator('input[autocomplete="current-password"]')
      .fill('user-password');
    await page.getByRole('button', { name: 'Войти' }).click();

    await page.waitForURL('**/profile');
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Профиль',
      }),
    ).toBeVisible();
    await expect(page.getByText(userSession.userName)).toBeVisible();
    await expect(page.getByText('Результатов пока нет')).toBeVisible();

    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('qa.token')))
      .toBe('e2e-user-token');
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('qa.me')))
      .toBe(JSON.stringify(userSession));

    expect(loginRequests).toHaveLength(1);
    expect(loginRequests[0]?.variables?.['input']).toEqual({
      email: userSession.email,
      password: 'user-password',
    });
  });

  test('authenticated user opening login is redirected to profile', async ({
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

    await page.goto('/login');

    await page.waitForURL('**/profile');
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Профиль',
      }),
    ).toBeVisible();
  });
});

async function seedUserSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-user-token');
    localStorage.setItem('qa.me', JSON.stringify(session));
  }, userSession);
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
