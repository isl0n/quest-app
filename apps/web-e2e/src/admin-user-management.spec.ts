import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => Record<string, unknown>
>;

type ManagedUser = {
  id: string;
  userName: string;
  email: string;
  role: 'ADMIN' | 'USER';
  _count: {
    results: number;
    archivedResults: number;
    authoredQuests: number;
  };
};

const adminSession = {
  id: 'admin-1',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

test.describe('admin user management flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
  });

  test('ADMIN creates, resets password, edits, and filters a managed user', async ({
    page,
  }) => {
    const createRequests: GraphQlBody[] = [];
    const updateRequests: GraphQlBody[] = [];
    const resetPasswordRequests: GraphQlBody[] = [];
    const usersRequests: GraphQlBody[] = [];

    const managedUserId = 'user-501';
    let managedUsers: ManagedUser[] = [
      {
        id: 'user-existing',
        userName: 'Роман',
        email: 'roman@quest.app',
        role: 'USER',
        _count: {
          results: 2,
          archivedResults: 1,
          authoredQuests: 0,
        },
      },
    ];

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      Users: (body) => {
        usersRequests.push(body);

        const args = body.variables?.['args'] as
          | {
              filter?: {
                userNameContains?: string;
                emailContains?: string;
                role?: 'ADMIN' | 'USER';
              };
            }
          | undefined;
        const userNameContains =
          args?.filter?.userNameContains?.trim().toLowerCase() ?? '';
        const emailContains =
          args?.filter?.emailContains?.trim().toLowerCase() ?? '';
        const role = args?.filter?.role ?? null;

        const items = managedUsers.filter((user) => {
          if (
            userNameContains &&
            !user.userName.toLowerCase().includes(userNameContains)
          ) {
            return false;
          }

          if (emailContains && !user.email.toLowerCase().includes(emailContains)) {
            return false;
          }

          if (role && user.role !== role) {
            return false;
          }

          return true;
        });

        return {
          usersPage: {
            __typename: 'UserPage',
            items: items.map((user) => ({
              __typename: 'User',
              id: user.id,
              userName: user.userName,
              email: user.email,
              role: user.role,
            })),
            totalCount: items.length,
          },
        };
      },
      AdminCreateUser: (body) => {
        createRequests.push(body);

        const input = body.variables?.['input'] as
          | {
              userName?: string;
              email?: string;
              password?: string;
              role?: 'ADMIN' | 'USER';
            }
          | undefined;
        const createdUser: ManagedUser = {
          id: managedUserId,
          userName: input?.userName ?? 'Новый пользователь',
          email: input?.email ?? 'new-user@quest.app',
          role: input?.role ?? 'USER',
          _count: {
            results: 0,
            archivedResults: 0,
            authoredQuests: 0,
          },
        };

        managedUsers = [createdUser, ...managedUsers];

        return {
          adminCreateUser: {
            __typename: 'User',
            id: createdUser.id,
            userName: createdUser.userName,
            email: createdUser.email,
            role: createdUser.role,
          },
        };
      },
      User: (body) => {
        const userId = body.variables?.['id'] as string | undefined;
        const user = managedUsers.find((item) => item.id === userId) ?? null;

        return {
          user: user
            ? {
                __typename: 'User',
                id: user.id,
                userName: user.userName,
                email: user.email,
                role: user.role,
                _count: {
                  __typename: 'UserCount',
                  results: user._count.results,
                  archivedResults: user._count.archivedResults,
                  authoredQuests: user._count.authoredQuests,
                },
              }
            : null,
        };
      },
      UserActiveResultsPage: () => ({
        questResultsPage: {
          __typename: 'QuestResultPage',
          items: [],
          totalCount: 0,
        },
      }),
      AdminResetPassword: (body) => {
        resetPasswordRequests.push(body);

        return {
          adminResetPassword: true,
        };
      },
      AdminUpdateUser: (body) => {
        updateRequests.push(body);

        const input = body.variables?.['input'] as
          | {
              id?: string;
              userName?: string;
              email?: string;
              role?: 'ADMIN' | 'USER';
            }
          | undefined;

        managedUsers = managedUsers.map((user) =>
          user.id === input?.id
            ? {
                ...user,
                userName: input?.userName ?? user.userName,
                email: input?.email ?? user.email,
                role: input?.role ?? user.role,
              }
            : user
        );

        const updatedUser =
          managedUsers.find((user) => user.id === input?.id) ?? managedUsers[0];

        return {
          adminUpdateUser: {
            __typename: 'User',
            id: updatedUser.id,
            userName: updatedUser.userName,
            email: updatedUser.email,
            role: updatedUser.role,
          },
        };
      },
    });

    await page.goto('/users');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Пользователи' })
    ).toBeVisible();
    await expect(page.getByText('Роман')).toBeVisible();

    await page.getByRole('link', { name: 'Добавить' }).click();

    await page.waitForURL('**/users/add');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Новый пользователь' })
    ).toBeVisible();

    await page.getByRole('textbox', { name: 'Имя пользователя' }).fill('  Космо админ  ');
    await page.getByRole('textbox', { name: 'Email' }).fill('cosmo-admin@quest.app');
    await page.getByRole('textbox', { name: 'Пароль' }).fill('  galaxy-pass  ');
    await page.getByRole('combobox', { name: 'Роль' }).selectOption({
      label: 'Администратор',
    });

    await page.getByRole('button', { name: 'Создать пользователя' }).click();

    await page.waitForURL(`**/users/${managedUserId}`);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Космо админ' })
    ).toBeVisible();
    await expect(page.getByText('cosmo-admin@quest.app')).toBeVisible();
    await expect(
      page.locator('.qa-user-card__field').filter({ hasText: 'Роль' })
    ).toContainText('Администратор');

    await page.getByRole('button', { name: 'Сменить пароль' }).click();

    await expect(
      page.getByRole('heading', { level: 2, name: 'Смена пароля' })
    ).toBeVisible();
    await page
      .getByRole('textbox', { name: 'Новый пароль' })
      .fill('  rotated-secret  ');
    await page.getByRole('button', { name: 'Сохранить' }).click();
    await expect(
      page.getByRole('heading', { level: 2, name: 'Смена пароля' })
    ).toHaveCount(0);

    await page.getByRole('link', { name: 'Редактировать' }).click();

    await page.waitForURL(`**/users/${managedUserId}/edit`);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Редактирование пользователя' })
    ).toBeVisible();
    await expect(
      page.getByRole('textbox', { name: 'Имя пользователя' })
    ).toHaveValue('Космо админ');
    await expect(page.getByRole('textbox', { name: 'Email' })).toHaveValue(
      'cosmo-admin@quest.app'
    );

    await page.getByRole('textbox', { name: 'Имя пользователя' }).fill('  Спутник  ');
    await page.getByRole('textbox', { name: 'Email' }).fill('sputnik@quest.app');
    await page.getByRole('combobox', { name: 'Роль' }).selectOption({
      label: 'Пользователь',
    });
    await page.getByRole('button', { name: 'Сохранить изменения' }).click();

    await page.waitForURL(`**/users/${managedUserId}`);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Спутник' })
    ).toBeVisible();
    await expect(page.getByText('sputnik@quest.app')).toBeVisible();
    await expect(
      page.locator('.qa-user-card__field').filter({ hasText: 'Роль' })
    ).toContainText('Пользователь');

    await page.getByRole('link', { name: 'К списку' }).click();

    await page.waitForURL('**/users');
    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page.getByRole('textbox', { name: 'Имя пользователя' }).fill('Спутник');
    await page.getByRole('combobox', { name: 'Роль' }).selectOption({
      label: 'Только пользователи',
    });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-users__user-name', { hasText: 'Спутник' })).toBeVisible();
    await expect(page.locator('.qa-users__user-email', { hasText: 'sputnik@quest.app' })).toBeVisible();
    await expect(page.locator('.qa-users__user-name', { hasText: 'Космо админ' })).toHaveCount(0);

    expect(createRequests).toHaveLength(1);
    expect(createRequests[0]?.variables?.['input']).toEqual({
      userName: 'Космо админ',
      email: 'cosmo-admin@quest.app',
      password: 'galaxy-pass',
      role: 'ADMIN',
    });

    expect(resetPasswordRequests).toHaveLength(1);
    expect(resetPasswordRequests[0]?.variables).toEqual({
      input: {
        userId: managedUserId,
        newPassword: 'rotated-secret',
      },
    });

    expect(updateRequests).toHaveLength(1);
    expect(updateRequests[0]?.variables).toEqual({
      input: {
        id: managedUserId,
        userName: 'Спутник',
        email: 'sputnik@quest.app',
        role: 'USER',
      },
    });

    const lastUsersRequest = usersRequests[usersRequests.length - 1];

    expect(lastUsersRequest?.variables?.['args']).toMatchObject({
      filter: {
        userNameContains: 'Спутник',
        role: 'USER',
      },
    });
  });
});

async function seedAdminSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-admin-token');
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

    const data = handlers[operationName](body);

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data }),
    });
  });
}
