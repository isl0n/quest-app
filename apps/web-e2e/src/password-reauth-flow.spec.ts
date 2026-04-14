import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlMockResult = {
  data?: Record<string, unknown>;
  errors?: Array<Record<string, unknown>>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => GraphQlMockResult
>;

const userSession = {
  id: 'password-return-user-1',
  email: 'password-return@quest.app',
  userName: 'password-return-user',
  role: 'USER',
} as const;

test.describe('password re-auth flow', () => {
  test('guest opens /profile/password, returns there after login, changes password, then logs in only with the new password', async ({
    page,
  }) => {
    const loginRequests: GraphQlBody[] = [];
    const changePasswordRequests: GraphQlBody[] = [];
    let activePassword = 'old-secret';

    await mockGraphQl(page, {
      Login: (body) => {
        loginRequests.push(body);

        const input = body.variables?.['input'] as
          | { email?: string; password?: string }
          | undefined;

        if (
          input?.email === userSession.email &&
          input.password === activePassword
        ) {
          return {
            data: {
              login: {
                __typename: 'AuthPayload',
                accessToken: `e2e-password-token-${loginRequests.length}`,
              },
            },
          };
        }

        return {
          errors: [
            {
              message: 'Invalid credentials',
            },
          ],
        };
      },
      Me: () => ({
        data: {
          me: {
            __typename: 'User',
            ...userSession,
          },
        },
      }),
      MyQuestTotalResults: () => ({
        data: {
          myQuestTotalResults: [],
        },
      }),
      ChangeMyPassword: (body) => {
        changePasswordRequests.push(body);

        const input = body.variables?.['input'] as
          | { currentPassword?: string; newPassword?: string }
          | undefined;

        if (input?.currentPassword !== activePassword || !input.newPassword) {
          return {
            errors: [
              {
                message: 'Invalid current password',
              },
            ],
          };
        }

        activePassword = input.newPassword;

        return {
          data: {
            changeMyPassword: true,
          },
        };
      },
    });

    await page.goto('/profile/password', { waitUntil: 'domcontentloaded' });

    await expect(page).toHaveURL(/\/login\?returnUrl=%2Fprofile%2Fpassword$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Вход' })
    ).toBeVisible();

    await login(page, userSession.email, 'old-secret');

    await expect(page).toHaveURL(/\/profile\/password$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Смена пароля' })
    ).toBeVisible();

    await page
      .locator('input[autocomplete="current-password"]')
      .fill('old-secret');
    await page
      .locator('input[autocomplete="new-password"]')
      .first()
      .fill('new-secret');
    await page
      .locator('input[autocomplete="new-password"]')
      .nth(1)
      .fill('new-secret');
    await page.getByRole('button', { name: 'Обновить пароль' }).click();

    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText('Пароль обновлён.')).toBeVisible();

    await page.getByRole('button', { name: 'Выйти' }).click();

    await expect(page).toHaveURL(/\/login(?:\?.*)?$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Вход' })
    ).toBeVisible();

    await login(page, userSession.email, 'old-secret');

    await expect(
      page.getByText('Неверный email или пароль.')
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login(?:\?.*)?$/);

    await login(page, userSession.email, 'new-secret');

    await expect(page).toHaveURL(/\/profile$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' })
    ).toBeVisible();
    await expect(page.getByText(userSession.userName)).toBeVisible();

    expect(changePasswordRequests).toHaveLength(1);
    expect(changePasswordRequests[0]?.variables?.['input']).toEqual({
      currentPassword: 'old-secret',
      newPassword: 'new-secret',
    });
    expect(loginRequests).toHaveLength(3);
    expect(loginRequests[0]?.variables?.['input']).toEqual({
      email: userSession.email,
      password: 'old-secret',
    });
    expect(loginRequests[1]?.variables?.['input']).toEqual({
      email: userSession.email,
      password: 'old-secret',
    });
    expect(loginRequests[2]?.variables?.['input']).toEqual({
      email: userSession.email,
      password: 'new-secret',
    });
  });
});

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

    const result = handlers[operationName](body);

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(result),
    });
  });
}
