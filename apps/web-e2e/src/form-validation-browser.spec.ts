import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => Record<string, unknown>
>;

const adminSession = {
  id: 'validation-admin-1',
  email: 'validation-admin@quest.app',
  userName: 'validation-admin',
  role: 'ADMIN',
} as const;

const userSession = {
  id: 'validation-user-1',
  email: 'validation-user@quest.app',
  userName: 'validation-user',
  role: 'USER',
} as const;

test.describe('browser form validation flow', () => {
  test('ADMIN sees create-user required and email-format validation before any mutation is sent', async ({
    page,
  }) => {
    const createRequests: GraphQlBody[] = [];

    await seedSession(page, adminSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      AdminCreateUser: (body) => {
        createRequests.push(body);

        return {
          adminCreateUser: {
            __typename: 'User',
            id: 'unexpected-user',
            userName: 'unexpected-user',
          },
        };
      },
    });

    await page.goto('/users/add', { waitUntil: 'domcontentloaded' });

    await page.getByRole('textbox', { name: 'Email' }).fill('invalid-email');
    await page.getByRole('button', { name: 'Создать пользователя' }).click();

    await expect(page).toHaveURL(/\/users\/add$/);
    await expect(page.getByText('Укажи имя пользователя.')).toBeVisible();
    await expect(page.getByText('Укажи корректный email.')).toBeVisible();
    await expect(page.getByText('Укажи пароль.')).toBeVisible();
    expect(createRequests).toHaveLength(0);
  });

  test('ADMIN sees edit-user local validation and stays on the same edit route without update mutation', async ({
    page,
  }) => {
    const updateRequests: GraphQlBody[] = [];

    await seedSession(page, adminSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      User: () => ({
        user: {
          __typename: 'User',
          id: 'user-validation-1',
          userName: 'Редактор',
          email: 'editor@quest.app',
          role: 'USER',
          _count: {
            __typename: 'UserCount',
            results: 0,
            archivedResults: 0,
            authoredQuests: 0,
          },
        },
      }),
      AdminUpdateUser: (body) => {
        updateRequests.push(body);

        return {
          adminUpdateUser: {
            __typename: 'User',
            id: 'user-validation-1',
            userName: 'unexpected',
            email: 'unexpected@quest.app',
            role: 'USER',
          },
        };
      },
    });

    await page.goto('/users/user-validation-1/edit', {
      waitUntil: 'domcontentloaded',
    });

    await expect(
      page.getByRole('heading', { level: 1, name: 'Редактирование пользователя' })
    ).toBeVisible();

    await page.getByRole('textbox', { name: 'Имя пользователя' }).fill('');
    await page.getByRole('textbox', { name: 'Email' }).fill('broken-email');
    await page.getByRole('button', { name: 'Сохранить изменения' }).click();

    await expect(page).toHaveURL(/\/users\/user-validation-1\/edit$/);
    await expect(page.getByText('Укажи имя пользователя.')).toBeVisible();
    await expect(page.getByText('Укажи корректный email.')).toBeVisible();
    expect(updateRequests).toHaveLength(0);
  });

  test('ADMIN sees create-quest local validation for empty and whitespace-only values before transport starts', async ({
    page,
  }) => {
    const createRequests: GraphQlBody[] = [];

    await seedSession(page, adminSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      QuestCreate: (body) => {
        createRequests.push(body);

        return {
          questCreate: {
            __typename: 'Quest',
            id: 'unexpected-quest',
            title: 'unexpected quest',
          },
        };
      },
    });

    await page.goto('/quests/add', { waitUntil: 'domcontentloaded' });

    const titleField = page.locator('mat-form-field', {
      has: page.getByRole('textbox', { name: 'Название' }),
    });
    const descriptionField = page.locator('mat-form-field', {
      has: page.getByRole('textbox', { name: 'Описание' }),
    });

    await page.getByRole('button', { name: 'Создать квест' }).click();

    await expect(page).toHaveURL(/\/quests\/add$/);
    await expect(titleField.getByText('Укажи название квеста.')).toBeVisible();
    expect(createRequests).toHaveLength(0);

    await page.getByRole('textbox', { name: 'Название' }).fill('   ');
    await page.getByRole('textbox', { name: 'Описание' }).fill('   ');
    await page.getByRole('button', { name: 'Создать квест' }).click();

    await expect(page).toHaveURL(/\/quests\/add$/);
    await expect(titleField.getByText('Укажи название квеста.')).toBeVisible();

    await page.getByRole('textbox', { name: 'Название' }).fill('Валидный заголовок');
    await page.getByRole('textbox', { name: 'Описание' }).fill('   ');
    await page.getByRole('button', { name: 'Создать квест' }).click();

    await expect(page).toHaveURL(/\/quests\/add$/);
    await expect(
      descriptionField.getByText('Укажи описание квеста.')
    ).toBeVisible();
    expect(createRequests).toHaveLength(0);
  });

  test('ADMIN sees edit-quest local validation and no update mutation is sent', async ({
    page,
  }) => {
    const updateRequests: GraphQlBody[] = [];

    await seedSession(page, adminSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      Quest: () => ({
        quest: {
          __typename: 'Quest',
          id: 'quest-validation-1',
          title: 'Редактируемый квест',
          description: 'Описание квеста',
          createdAt: '2026-04-06T12:30:00.000Z',
          isDraft: true,
          author: {
            __typename: 'User',
            id: adminSession.id,
            userName: adminSession.userName,
            email: adminSession.email,
          },
          _count: {
            __typename: 'QuestCountOutputType',
            questions: 0,
          },
        },
      }),
      Questions: () => ({
        questions: [],
      }),
      Answers: () => ({
        answers: [],
      }),
      QuestUpdate: (body) => {
        updateRequests.push(body);

        return {
          questUpdate: {
            __typename: 'Quest',
            id: 'quest-validation-1',
            title: 'unexpected update',
          },
        };
      },
    });

    await page.goto('/quests/quest-validation-1/edit', {
      waitUntil: 'domcontentloaded',
    });

    await expect(
      page.getByRole('heading', { level: 1, name: 'Редактирование квеста' })
    ).toBeVisible();

    await page.getByRole('textbox', { name: 'Название' }).fill('');
    await page.getByRole('textbox', { name: 'Описание' }).fill('');
    await page.getByRole('button', { name: 'Сохранить изменения' }).click();

    await expect(page).toHaveURL(/\/quests\/quest-validation-1\/edit$/);
    await expect(page.getByText('Укажи название квеста.')).toBeVisible();
    await expect(page.getByText('Укажи описание квеста.')).toBeVisible();
    expect(updateRequests).toHaveLength(0);
  });

  test('USER sees password-change local validation for blank current password and mismatched confirmation', async ({
    page,
  }) => {
    const changePasswordRequests: GraphQlBody[] = [];

    await seedSession(page, userSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      ChangeMyPassword: (body) => {
        changePasswordRequests.push(body);

        return {
          changeMyPassword: true,
        };
      },
    });

    await page.goto('/profile/password', { waitUntil: 'domcontentloaded' });

    await expect(
      page.getByRole('heading', { level: 1, name: 'Смена пароля' })
    ).toBeVisible();

    await page
      .locator('input[autocomplete="current-password"]')
      .fill('   ');
    await page
      .locator('input[autocomplete="new-password"]')
      .first()
      .fill('new-secret');
    await page
      .locator('input[autocomplete="new-password"]')
      .nth(1)
      .fill('new-secret');
    await page.getByRole('button', { name: 'Обновить пароль' }).click();

    await expect(page).toHaveURL(/\/profile\/password$/);
    await expect(page.getByText('Укажи текущий пароль.')).toBeVisible();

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
      .fill('other-secret');
    await page.getByRole('button', { name: 'Обновить пароль' }).click();

    await expect(page).toHaveURL(/\/profile\/password$/);
    await expect(page.getByText('Пароли не совпадают.')).toBeVisible();
    expect(changePasswordRequests).toHaveLength(0);
  });
});

async function seedSession(
  page: Page,
  session: typeof adminSession | typeof userSession
): Promise<void> {
  await page.addInitScript((currentSession) => {
    localStorage.setItem('qa.token', 'e2e-validation-token');
    localStorage.setItem('qa.me', JSON.stringify(currentSession));
  }, session);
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
