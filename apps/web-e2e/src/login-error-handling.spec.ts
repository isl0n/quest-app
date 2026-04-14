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
    };

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => GraphQlHandlerResult
>;

test.describe('login error handling flow', () => {
  test('guest stays on login with a clear message after invalid credentials', async ({
    page,
  }) => {
    const loginRequests: GraphQlBody[] = [];

    await mockGraphQl(page, {
      Login: (body) => {
        loginRequests.push(body);

        return {
          __errors: [
            {
              message: 'Invalid credentials',
              extensions: {
                code: 'UNAUTHENTICATED',
              },
            },
          ],
        };
      },
    });

    await page.goto('/login?returnUrl=%2Fquests', {
      waitUntil: 'domcontentloaded',
    });

    await page.getByLabel('Email').fill('user@quest.app');
    await page
      .locator('input[autocomplete="current-password"]')
      .fill('wrong-password');
    await page.getByRole('button', { name: 'Войти' }).click();

    await page.waitForURL('**/login?returnUrl=%2Fquests');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Вход' })
    ).toBeVisible();
    await expect(
      page.getByRole('alert').getByText('Неверный email или пароль.')
    ).toBeVisible();
    await expect(page.getByLabel('Email')).toHaveValue('user@quest.app');
    await expect(
      page.locator('input[autocomplete="current-password"]')
    ).toHaveValue('wrong-password');
    await expect(page.getByRole('button', { name: 'Войти' })).toBeEnabled();

    const storageState = await page.evaluate(() => ({
      token: localStorage.getItem('qa.token'),
      me: localStorage.getItem('qa.me'),
    }));

    expect(storageState).toEqual({
      token: null,
      me: null,
    });
    expect(loginRequests).toHaveLength(1);
    expect(loginRequests[0]?.variables?.['input']).toEqual({
      email: 'user@quest.app',
      password: 'wrong-password',
    });
  });

  test('guest sees rate-limit copy and can retry submission later from the same login page', async ({
    page,
  }) => {
    let attempts = 0;

    await mockGraphQl(page, {
      Login: () => {
        attempts += 1;

        if (attempts === 1) {
          return {
            __status: 429,
            __errors: [
              {
                message: 'Too many requests',
                extensions: {
                  code: 'RATE_LIMITED',
                },
              },
            ],
          };
        }

        return {
          __errors: [
            {
              message: 'Too many requests',
              extensions: {
                code: 'RATE_LIMITED',
              },
            },
          ],
        };
      },
    });

    await page.goto('/login', { waitUntil: 'domcontentloaded' });

    await page.getByLabel('Email').fill('admin@quest.app');
    await page
      .locator('input[autocomplete="current-password"]')
      .fill('blocked-password');
    await page.getByRole('button', { name: 'Войти' }).click();

    await expect(
      page
        .getByRole('alert')
        .getByText('Слишком много попыток входа. Попробуйте позже.')
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Войти' })).toBeEnabled();

    await page.getByRole('button', { name: 'Войти' }).click();

    await expect(
      page
        .getByRole('alert')
        .getByText('Слишком много попыток входа. Попробуйте позже.')
    ).toBeVisible();
    expect(attempts).toBe(2);
  });

  test('guest sees generic login failure and theme toggle still works on the public page', async ({
    page,
  }) => {
    await mockGraphQl(page, {
      Login: () => ({
        __status: 503,
        __errors: [
          {
            message: 'Service unavailable',
          },
        ],
      }),
    });

    await page.goto('/login', { waitUntil: 'domcontentloaded' });

    await page.getByLabel('Email').fill('ops@quest.app');
    await page
      .locator('input[autocomplete="current-password"]')
      .fill('ops-password');
    await page.getByRole('button', { name: 'Войти' }).click();

    await expect(
      page
        .getByRole('alert')
        .getByText('Не удалось войти. Проверьте данные и попробуйте ещё раз.')
    ).toBeVisible();

    await page
      .getByRole('button', { name: 'Переключить на тёмную тему' })
      .click();

    await expect
      .poll(() =>
        page.evaluate(() => ({
          theme: localStorage.getItem('qa.theme'),
          rootDark: document.documentElement.classList.contains('theme-dark'),
          bodyDark: document.body.classList.contains('theme-dark'),
          tailwindDark: document.documentElement.classList.contains('dark'),
        }))
      )
      .toEqual({
        theme: 'dark',
        rootDark: true,
        bodyDark: true,
        tailwindDark: true,
      });
  });
});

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

    if ('__errors' in result) {
      await route.fulfill({
        status: result.__status ?? 200,
        contentType: 'application/json',
        body: JSON.stringify({
          errors: result.__errors,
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
