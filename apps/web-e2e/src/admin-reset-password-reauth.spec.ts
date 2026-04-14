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

const adminSession = {
  id: 'admin-reset-1',
  email: 'admin-reset@quest.app',
  userName: 'admin-reset',
  role: 'ADMIN',
} as const;

const managedUserSession = {
  id: 'user-reset-1',
  email: 'reset-target@quest.app',
  userName: 'reset-target',
  role: 'USER',
} as const;

test.describe('admin reset-password reauth flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
  });

  test('ADMIN resets a user password, old credentials stop working, and the new password unlocks /profile', async ({
    page,
  }) => {
    const resetPasswordRequests: GraphQlBody[] = [];
    const loginRequests: GraphQlBody[] = [];
    const profileRequests: GraphQlBody[] = [];

    let activeSession: typeof adminSession | typeof managedUserSession =
      adminSession;
    let currentPassword = 'initial-secret';

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...activeSession,
        },
      }),
      User: () => ({
        user: {
          __typename: 'User',
          id: managedUserSession.id,
          userName: managedUserSession.userName,
          email: managedUserSession.email,
          role: managedUserSession.role,
          _count: {
            __typename: 'UserCount',
            results: 0,
            archivedResults: 0,
            authoredQuests: 0,
          },
        },
      }),
      UserActiveResultsPage: () => ({
        questResultsPage: {
          __typename: 'QuestResultPage',
          items: [],
          totalCount: 0,
        },
      }),
      AdminResetPassword: (body) => {
        resetPasswordRequests.push(body);

        const input = body.variables?.['input'] as
          | {
              userId?: string;
              newPassword?: string;
            }
          | undefined;

        currentPassword = input?.newPassword ?? currentPassword;

        return {
          adminResetPassword: true,
        };
      },
      Login: (body) => {
        loginRequests.push(body);

        const input = body.variables?.['input'] as
          | {
              email?: string;
              password?: string;
            }
          | undefined;

        if (
          input?.email === managedUserSession.email &&
          input.password === currentPassword
        ) {
          activeSession = managedUserSession;

          return {
            login: {
              __typename: 'AuthPayload',
              accessToken: 'e2e-reset-user-token',
            },
          };
        }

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
      MyQuestTotalResults: (body) => {
        profileRequests.push(body);

        return {
          myQuestTotalResults: [],
        };
      },
    });

    await page.goto(`/users/${managedUserSession.id}`);

    await expect(
      page.getByRole('heading', { level: 1, name: managedUserSession.userName })
    ).toBeVisible();
    await expect(page.getByText(managedUserSession.email)).toBeVisible();

    await page.getByRole('button', { name: 'Сменить пароль' }).click();

    await expect(
      page.getByRole('heading', { level: 2, name: 'Смена пароля' })
    ).toBeVisible();
    await page.getByRole('textbox', { name: 'Новый пароль' }).fill('  stellar-reset  ');
    await page.getByRole('button', { name: 'Сохранить' }).click();

    await expect(
      page.getByRole('heading', { level: 2, name: 'Смена пароля' })
    ).toHaveCount(0);

    await page.getByRole('button', { name: 'Выйти' }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Вход' })
    ).toBeVisible();

    await page.getByLabel('Email').fill(managedUserSession.email);
    await page.locator('input[autocomplete="current-password"]').fill('initial-secret');
    await page.getByRole('button', { name: 'Войти' }).click();

    await expect(
      page.getByRole('alert').getByText('Неверный email или пароль.')
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);

    await page.locator('input[autocomplete="current-password"]').fill('stellar-reset');
    await page.getByRole('button', { name: 'Войти' }).click();

    await expect(page).toHaveURL(/\/profile$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' })
    ).toBeVisible();
    await expect(page.getByText(managedUserSession.userName, { exact: true })).toBeVisible();

    expect(resetPasswordRequests).toHaveLength(1);
    expect(resetPasswordRequests[0]?.variables).toEqual({
      input: {
        userId: managedUserSession.id,
        newPassword: 'stellar-reset',
      },
    });

    expect(loginRequests).toHaveLength(2);
    expect(loginRequests[0]?.variables?.['input']).toEqual({
      email: managedUserSession.email,
      password: 'initial-secret',
    });
    expect(loginRequests[1]?.variables?.['input']).toEqual({
      email: managedUserSession.email,
      password: 'stellar-reset',
    });

    expect(profileRequests).toHaveLength(1);
    expect(profileRequests[0]?.variables?.['args']).toMatchObject({
      take: 10,
    });

    await expect
      .poll(() =>
        page.evaluate(() => ({
          token: localStorage.getItem('qa.token'),
          me: localStorage.getItem('qa.me'),
        }))
      )
      .toEqual({
        token: 'e2e-reset-user-token',
        me: JSON.stringify(managedUserSession),
      });
  });
});

async function seedAdminSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-reset-admin-token');
    localStorage.setItem('qa.me', JSON.stringify(session));
  }, adminSession);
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
