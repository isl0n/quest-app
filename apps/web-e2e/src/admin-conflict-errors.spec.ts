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
  id: 'admin-conflict-1',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

test.describe('admin conflict error handling flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
  });

  test('ADMIN sees duplicate email error on the create-user form and it clears after editing the field', async ({
    page,
  }) => {
    const createRequests: GraphQlBody[] = [];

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
          __errors: [
            {
              message: 'Email already exists',
              extensions: {
                code: 'P2002',
              },
            },
          ],
        };
      },
    });

    await page.goto('/users/add', { waitUntil: 'domcontentloaded' });

    await page.getByRole('textbox', { name: 'Имя пользователя' }).fill('Космо тест');
    await page.getByRole('textbox', { name: 'Email' }).fill('taken@quest.app');
    await page.getByRole('textbox', { name: 'Пароль' }).fill('secret-pass');
    await page.getByRole('button', { name: 'Создать пользователя' }).click();

    await page.waitForURL('**/users/add');
    await expect(
      page.getByText('Пользователь с таким email уже существует.')
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Новый пользователь' })
    ).toBeVisible();

    await page.getByRole('textbox', { name: 'Email' }).fill('fresh@quest.app');

    await expect(
      page.getByText('Пользователь с таким email уже существует.')
    ).toHaveCount(0);
    expect(createRequests).toHaveLength(1);
    expect(createRequests[0]?.variables?.['input']).toEqual({
      userName: 'Космо тест',
      email: 'taken@quest.app',
      password: 'secret-pass',
      role: 'USER',
    });
  });

  test('ADMIN sees duplicate user-name error on the edit-user form and stays on the same user page', async ({
    page,
  }) => {
    const updateRequests: GraphQlBody[] = [];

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
          id: 'user-701',
          userName: 'Текущий пользователь',
          email: 'current@quest.app',
          role: 'USER',
          _count: {
            __typename: 'UserCount',
            results: 1,
            archivedResults: 0,
            authoredQuests: 0,
          },
        },
      }),
      AdminUpdateUser: (body) => {
        updateRequests.push(body);

        return {
          __errors: [
            {
              message: 'UserName already exists',
              extensions: {
                code: 'P2002',
              },
            },
          ],
        };
      },
    });

    await page.goto('/users/user-701/edit', { waitUntil: 'domcontentloaded' });

    await expect(
      page.getByRole('heading', { level: 1, name: 'Редактирование пользователя' })
    ).toBeVisible();

    await page
      .getByRole('textbox', { name: 'Имя пользователя' })
      .fill('Занятое имя');
    await page.getByRole('button', { name: 'Сохранить изменения' }).click();

    await page.waitForURL('**/users/user-701/edit');
    await expect(
      page.getByText('Пользователь с таким именем уже существует.')
    ).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Email' })).toHaveValue(
      'current@quest.app'
    );

    await page
      .getByRole('textbox', { name: 'Имя пользователя' })
      .fill('Свободное имя');

    await expect(
      page.getByText('Пользователь с таким именем уже существует.')
    ).toHaveCount(0);
    expect(updateRequests).toHaveLength(1);
    expect(updateRequests[0]?.variables?.['input']).toEqual({
      id: 'user-701',
      userName: 'Занятое имя',
      email: 'current@quest.app',
      role: 'USER',
    });
  });

  test('ADMIN sees duplicate title error on the create-quest form and keeps entered description', async ({
    page,
  }) => {
    const createRequests: GraphQlBody[] = [];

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
          __errors: [
            {
              message: 'Quest title already exists',
              extensions: {
                code: 'CONFLICT',
              },
            },
          ],
        };
      },
    });

    await page.goto('/quests/add', { waitUntil: 'domcontentloaded' });

    await page.getByRole('textbox', { name: 'Название' }).fill('Космос');
    await page
      .getByRole('textbox', { name: 'Описание' })
      .fill('Описание должно остаться в форме.');
    await page.getByRole('button', { name: 'Создать квест' }).click();

    await page.waitForURL('**/quests/add');
    await expect(
      page.getByText('Квест с таким названием уже существует.')
    ).toBeVisible();
    await expect(
      page.getByRole('textbox', { name: 'Описание' })
    ).toHaveValue('Описание должно остаться в форме.');

    await page.getByRole('textbox', { name: 'Название' }).fill('Космос 2');

    await expect(
      page.getByText('Квест с таким названием уже существует.')
    ).toHaveCount(0);
    expect(createRequests).toHaveLength(1);
    expect(createRequests[0]?.variables?.['input']).toEqual({
      title: 'Космос',
      description: 'Описание должно остаться в форме.',
    });
  });

  test('ADMIN sees duplicate title error on the edit-quest form and remains on edit route', async ({
    page,
  }) => {
    const updateRequests: GraphQlBody[] = [];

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
          id: 'quest-901',
          title: 'Редактируемый квест',
          description: 'Текущее описание квеста.',
          createdAt: '2026-04-06T10:00:00.000Z',
          isDraft: true,
          author: {
            __typename: 'User',
            id: adminSession.id,
            userName: adminSession.userName,
            email: adminSession.email,
          },
          _count: {
            __typename: 'QuestCountOutputType',
            questions: 1,
          },
        },
      }),
      Questions: () => ({
        questions: [
          {
            __typename: 'Question',
            id: 'question-901',
            questId: 'quest-901',
            order: 1,
            text: 'Сколько планет в системе?',
          },
        ],
      }),
      Answers: () => ({
        answers: [
          {
            __typename: 'Answer',
            id: 'answer-901',
            questionId: 'question-901',
            text: 'Одна',
            isCorrect: false,
          },
          {
            __typename: 'Answer',
            id: 'answer-902',
            questionId: 'question-901',
            text: 'Восемь',
            isCorrect: true,
          },
        ],
      }),
      QuestUpdate: (body) => {
        updateRequests.push(body);

        return {
          __errors: [
            {
              message: 'Quest title already exists',
              extensions: {
                code: 'CONFLICT',
              },
            },
          ],
        };
      },
    });

    await page.goto('/quests/quest-901/edit', {
      waitUntil: 'domcontentloaded',
    });

    await expect(
      page.getByRole('heading', { level: 1, name: 'Редактирование квеста' })
    ).toBeVisible();

    await page.getByRole('textbox', { name: 'Название' }).fill('Повторяющийся квест');
    await page.getByRole('button', { name: 'Сохранить изменения' }).click();

    await page.waitForURL('**/quests/quest-901/edit');
    await expect(
      page.getByText('Квест с таким названием уже существует.')
    ).toBeVisible();
    await expect(
      page.getByRole('textbox', { name: 'Описание' })
    ).toHaveValue('Текущее описание квеста.');

    await page.getByRole('textbox', { name: 'Название' }).fill('Уникальный квест');

    await expect(
      page.getByText('Квест с таким названием уже существует.')
    ).toHaveCount(0);
    expect(updateRequests).toHaveLength(1);
    expect(updateRequests[0]?.variables).toEqual({
      id: 'quest-901',
      input: {
        title: 'Повторяющийся квест',
        description: 'Текущее описание квеста.',
        isDraft: true,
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
