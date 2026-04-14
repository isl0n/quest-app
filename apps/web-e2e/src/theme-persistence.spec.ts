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
  id: 'theme-user-1',
  email: 'theme-user@quest.app',
  userName: 'theme-user',
  role: 'USER',
} as const;

const adminSession = {
  id: 'theme-admin-1',
  email: 'theme-admin@quest.app',
  userName: 'theme-admin',
  role: 'ADMIN',
} as const;

test.describe('theme persistence flow', () => {
  test('USER toggles dark theme, keeps it after reload, and logout does not clear persisted theme', async ({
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

    await page.goto('/profile', { waitUntil: 'domcontentloaded' });

    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' })
    ).toBeVisible();
    await expectTheme(page, {
      storedTheme: null,
      rootClass: 'theme-light',
      bodyClass: 'theme-light',
      tailwindDark: false,
    });

    await page
      .getByRole('button', { name: 'Включить тёмную тему' })
      .click();
    await expect(
      page.getByRole('button', { name: 'Включить светлую тему' })
    ).toBeVisible();

    await expectTheme(page, {
      storedTheme: 'dark',
      rootClass: 'theme-dark',
      bodyClass: 'theme-dark',
      tailwindDark: true,
    });

    await page.reload({ waitUntil: 'domcontentloaded' });

    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' })
    ).toBeVisible();
    await expectTheme(page, {
      storedTheme: 'dark',
      rootClass: 'theme-dark',
      bodyClass: 'theme-dark',
      tailwindDark: true,
    });

    await page.getByRole('button', { name: 'Выйти' }).click();

    await page.waitForURL('**/login');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Вход' })
    ).toBeVisible();
    await expectTheme(page, {
      storedTheme: 'dark',
      rootClass: 'theme-dark',
      bodyClass: 'theme-dark',
      tailwindDark: true,
    });

    const sessionState = await page.evaluate(() => ({
      token: localStorage.getItem('qa.token'),
      me: localStorage.getItem('qa.me'),
      theme: localStorage.getItem('qa.theme'),
    }));

    expect(sessionState).toEqual({
      token: null,
      me: null,
      theme: 'dark',
    });
  });

  test('ADMIN starts from persisted dark theme on archive and can switch back to light across reload', async ({
    page,
  }) => {
    await seedSession(page, adminSession, {
      'qa.theme': 'dark',
    });
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      QuestResultArchives: () => ({
        questResultArchivesPage: {
          __typename: 'QuestResultArchivePage',
          items: [],
          totalCount: 0,
        },
      }),
    });

    await page.goto('/archive', { waitUntil: 'domcontentloaded' });

    await expect(
      page.getByRole('heading', { level: 1, name: 'Архив' })
    ).toBeVisible();
    await expectTheme(page, {
      storedTheme: 'dark',
      rootClass: 'theme-dark',
      bodyClass: 'theme-dark',
      tailwindDark: true,
    });

    await page
      .getByRole('button', { name: 'Включить светлую тему' })
      .click();
    await expect(
      page.getByRole('button', { name: 'Включить тёмную тему' })
    ).toBeVisible();

    await expectTheme(page, {
      storedTheme: 'light',
      rootClass: 'theme-light',
      bodyClass: 'theme-light',
      tailwindDark: false,
    });

    await page.reload({ waitUntil: 'domcontentloaded' });

    await expect(
      page.getByRole('heading', { level: 1, name: 'Архив' })
    ).toBeVisible();
    await expectTheme(page, {
      storedTheme: 'light',
      rootClass: 'theme-light',
      bodyClass: 'theme-light',
      tailwindDark: false,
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
        localStorage.setItem('qa.token', 'e2e-theme-token');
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

    const data = handlers[operationName](body);

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data }),
    });
  });
}

async function expectTheme(
  page: Page,
  expected: {
    storedTheme: 'light' | 'dark' | null;
    rootClass: 'theme-light' | 'theme-dark';
    bodyClass: 'theme-light' | 'theme-dark';
    tailwindDark: boolean;
  }
): Promise<void> {
  await expect
    .poll(async () => readThemeState(page, expected))
    .toEqual({
      storedTheme: expected.storedTheme,
      rootHasExpectedClass: true,
      bodyHasExpectedClass: true,
      rootHasTailwindDark: expected.tailwindDark,
      bodyHasTailwindDark: expected.tailwindDark,
    });
}

async function readThemeState(
  page: Page,
  expected: {
    rootClass: 'theme-light' | 'theme-dark';
    bodyClass: 'theme-light' | 'theme-dark';
  }
): Promise<{
  storedTheme: string | null;
  rootHasExpectedClass: boolean;
  bodyHasExpectedClass: boolean;
  rootHasTailwindDark: boolean;
  bodyHasTailwindDark: boolean;
}> {
  return page.evaluate(
    ({
      expectedRootClass,
      expectedBodyClass,
    }: {
      expectedRootClass: 'theme-light' | 'theme-dark';
      expectedBodyClass: 'theme-light' | 'theme-dark';
    }) => ({
      storedTheme: localStorage.getItem('qa.theme'),
      rootHasExpectedClass:
        document.documentElement.classList.contains(expectedRootClass),
      bodyHasExpectedClass: document.body.classList.contains(expectedBodyClass),
      rootHasTailwindDark: document.documentElement.classList.contains('dark'),
      bodyHasTailwindDark: document.body.classList.contains('dark'),
    }),
    {
      expectedRootClass: expected.rootClass,
      expectedBodyClass: expected.bodyClass,
    }
  );
}
