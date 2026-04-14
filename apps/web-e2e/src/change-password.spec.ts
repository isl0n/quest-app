import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlMockResult = {
  data?: Record<string, unknown>;
  errors?: Array<Record<string, unknown>>;
};

type GraphQlHandlers = Record<string, (body: GraphQlBody) => GraphQlMockResult>;

const userSession = {
  id: 'user-password-1',
  email: 'password-user@quest.app',
  userName: 'password-player',
  role: 'USER',
} as const;

test.describe('change password flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedUserSession(page);
  });

  test('USER opens the password page from profile and changes the password', async ({
    page,
  }) => {
    const changePasswordRequests: GraphQlBody[] = [];

    await mockGraphQl(page, {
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

        return {
          data: {
            changeMyPassword: true,
          },
        };
      },
    });

    await page.goto('/profile');

    await page.getByRole('link', { name: 'Сменить пароль' }).click();

    await page.waitForURL('**/profile/password');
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

    await page.waitForURL('**/profile');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' })
    ).toBeVisible();
    await expect(page.getByText('Пароль обновлён.')).toBeVisible();

    expect(changePasswordRequests).toHaveLength(1);
    expect(changePasswordRequests[0]?.variables?.['input']).toEqual({
      currentPassword: 'old-secret',
      newPassword: 'new-secret',
    });
  });

  test('USER sees a field error when the current password is invalid', async ({
    page,
  }) => {
    await mockGraphQl(page, {
      Me: () => ({
        data: {
          me: {
            __typename: 'User',
            ...userSession,
          },
        },
      }),
      ChangeMyPassword: () => ({
        errors: [
          {
            message: 'Invalid current password',
          },
        ],
      }),
    });

    await page.goto('/profile/password');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Смена пароля' })
    ).toBeVisible();

    await page
      .locator('input[autocomplete="current-password"]')
      .fill('bad-secret');
    await page
      .locator('input[autocomplete="new-password"]')
      .first()
      .fill('new-secret');
    await page
      .locator('input[autocomplete="new-password"]')
      .nth(1)
      .fill('new-secret');
    await page.getByRole('button', { name: 'Обновить пароль' }).click();

    await page.waitForURL('**/profile/password');
    await expect(page.getByText('Текущий пароль указан неверно.')).toBeVisible();
  });
});

async function seedUserSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-password-token');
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

    const result = handlers[operationName](body);

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(result),
    });
  });
}
