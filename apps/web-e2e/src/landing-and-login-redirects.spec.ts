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
  id: 'landing-user-1',
  email: 'landing-user@quest.app',
  userName: 'landing-user',
  role: 'USER',
} as const;

const adminSession = {
  id: 'landing-admin-1',
  email: 'landing-admin@quest.app',
  userName: 'landing-admin',
  role: 'ADMIN',
} as const;

test.describe('landing and login redirects flow', () => {
  test('guest opens /, goes to /login, and successful login without returnUrl lands on /profile', async ({
    page,
  }) => {
    const loginRequests: GraphQlBody[] = [];

    await mockGraphQl(page, {
      Login: (body) => {
        loginRequests.push(body);

        return {
          login: {
            __typename: 'AuthPayload',
            accessToken: 'e2e-landing-user-token',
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

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Вход' })
    ).toBeVisible();

    await login(page, userSession.email, 'landing-password');

    await expect(page).toHaveURL(/\/profile$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' })
    ).toBeVisible();
    await expect(
      page.getByText(userSession.userName, { exact: true })
    ).toBeVisible();

    expect(loginRequests).toHaveLength(1);
    expect(loginRequests[0]?.variables?.['input']).toEqual({
      email: userSession.email,
      password: 'landing-password',
    });
  });

  test('authenticated USER opening / is redirected straight to /profile', async ({
    page,
  }) => {
    await seedSession(page, userSession);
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

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    await expect(page).toHaveURL(/\/profile$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' })
    ).toBeVisible();
  });

  test('authenticated USER opening /login with admin returnUrl is safely redirected back to /profile', async ({
    page,
  }) => {
    const archiveRequests: GraphQlBody[] = [];

    await seedSession(page, userSession);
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

    await page.goto('/login?returnUrl=%2Farchive', {
      waitUntil: 'domcontentloaded',
    });

    await expect(page).toHaveURL(/\/profile$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' })
    ).toBeVisible();
    expect(archiveRequests).toHaveLength(0);
  });

  test('authenticated ADMIN opening /login with admin returnUrl is sent to the requested admin page', async ({
    page,
  }) => {
    const archiveRequests: GraphQlBody[] = [];

    await seedSession(page, adminSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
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

    await page.goto('/login?returnUrl=%2Farchive', {
      waitUntil: 'domcontentloaded',
    });

    await expect(page).toHaveURL(/\/archive$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Архив' })
    ).toBeVisible();
    expect(archiveRequests).toHaveLength(1);
  });
});

async function seedSession(
  page: Page,
  session: typeof userSession | typeof adminSession
): Promise<void> {
  await page.addInitScript((currentSession) => {
    localStorage.setItem('qa.token', 'e2e-landing-token');
    localStorage.setItem('qa.me', JSON.stringify(currentSession));
  }, session);
}

async function login(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  await page.getByLabel('Email').fill(email);
  await page.locator('input[autocomplete="current-password"]').fill(password);
  await page.getByRole('button', { name: 'Войти' }).click();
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
