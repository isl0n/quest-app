import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlErrorShape = {
  message: string;
  extensions?: Record<string, unknown>;
};

type GraphQlSuccessPayload = Record<string, unknown>;

type GraphQlHandlerResult =
  | GraphQlSuccessPayload
  | {
      __errors: GraphQlErrorShape[];
      __status?: number;
    }
  | {
      __status: number;
      __data?: GraphQlSuccessPayload;
      __errors?: GraphQlErrorShape[];
    };

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => GraphQlHandlerResult
>;

const userSession = {
  id: 'expired-user-1',
  email: 'expired-user@quest.app',
  userName: 'expired-user',
  role: 'USER',
} as const;

const adminSession = {
  id: 'expired-admin-1',
  email: 'expired-admin@quest.app',
  userName: 'expired-admin',
  role: 'ADMIN',
} as const;

test.describe('auth expiration handling flow', () => {
  test('USER is redirected to login with returnUrl when quests query returns UNAUTHENTICATED', async ({
    page,
  }) => {
    await seedSession(page, userSession, {
      'qa.theme': 'dark',
      'qa.view.quests': JSON.stringify({
        pageSize: 10,
        sort: { field: 'title', direction: 'asc' },
      }),
      'qa.view.profileResults': JSON.stringify({
        take: 20,
      }),
    });

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      Quests: () => ({
        __errors: [
          {
            message: 'Сессия истекла.',
            extensions: {
              code: 'UNAUTHENTICATED',
            },
          },
        ],
      }),
    });

    await page.goto('/quests', { waitUntil: 'domcontentloaded' });

    await page.waitForURL('**/login?returnUrl=%2Fquests');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Вход' })
    ).toBeVisible();

    const storageState = await page.evaluate(() => ({
      token: localStorage.getItem('qa.token'),
      me: localStorage.getItem('qa.me'),
      questsView: localStorage.getItem('qa.view.quests'),
      profileResultsView: localStorage.getItem('qa.view.profileResults'),
      theme: localStorage.getItem('qa.theme'),
    }));

    expect(storageState).toEqual({
      token: null,
      me: null,
      questsView: null,
      profileResultsView: null,
      theme: 'dark',
    });
  });

  test('ADMIN is redirected to login with returnUrl when archive query returns HTTP 401', async ({
    page,
  }) => {
    await seedSession(page, adminSession, {
      'qa.view.archive': JSON.stringify({
        pageSize: 25,
      }),
      'qa.view.users': JSON.stringify({
        pageSize: 10,
      }),
    });

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      QuestResultArchives: () => ({
        __status: 401,
        __errors: [
          {
            message: 'Unauthorized',
          },
        ],
      }),
    });

    await page.goto('/archive', { waitUntil: 'domcontentloaded' });

    await page.waitForURL('**/login?returnUrl=%2Farchive');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Вход' })
    ).toBeVisible();

    const storageState = await page.evaluate(() => ({
      token: localStorage.getItem('qa.token'),
      me: localStorage.getItem('qa.me'),
      archiveView: localStorage.getItem('qa.view.archive'),
      usersView: localStorage.getItem('qa.view.users'),
    }));

    expect(storageState).toEqual({
      token: null,
      me: null,
      archiveView: null,
      usersView: null,
    });
  });

  test('bootstrap me hydration failure redirects to login before a protected profile page becomes usable', async ({
    page,
  }) => {
    await seedSession(page, userSession, {
      'qa.theme': 'dark',
      'qa.view.profileResults': JSON.stringify({
        take: 10,
      }),
    });

    await mockGraphQl(page, {
      Me: () => ({
        __errors: [
          {
            message: 'Сессия больше не действительна.',
            extensions: {
              code: 'UNAUTHENTICATED',
            },
          },
        ],
      }),
    });

    await page.goto('/profile/password', { waitUntil: 'domcontentloaded' });

    await page.waitForURL('**/login?returnUrl=%2Fprofile%2Fpassword');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Вход' })
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Смена пароля' })
    ).toHaveCount(0);

    const storageState = await page.evaluate(() => ({
      token: localStorage.getItem('qa.token'),
      me: localStorage.getItem('qa.me'),
      profileResultsView: localStorage.getItem('qa.view.profileResults'),
      theme: localStorage.getItem('qa.theme'),
    }));

    expect(storageState).toEqual({
      token: null,
      me: null,
      profileResultsView: null,
      theme: 'dark',
    });
  });
});

async function seedSession(
  page: Page,
  session: typeof userSession | typeof adminSession,
  extras: Record<string, string> = {}
): Promise<void> {
  await page.addInitScript(
    ({ currentSession, currentExtras }) => {
      if (!localStorage.getItem('qa.token')) {
        localStorage.setItem('qa.token', 'e2e-expired-token');
      }
      if (!localStorage.getItem('qa.me')) {
        localStorage.setItem('qa.me', JSON.stringify(currentSession));
      }

      for (const [key, value] of Object.entries(currentExtras)) {
        if (!localStorage.getItem(key)) {
          localStorage.setItem(key, value);
        }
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

    const result = handlers[operationName](body);

    if ('__errors' in result || '__status' in result) {
      await route.fulfill({
        status: '__status' in result ? result.__status : 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...(result.__data ? { data: result.__data } : {}),
          ...(result.__errors ? { errors: result.__errors } : {}),
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: result }),
    });
  });
}
