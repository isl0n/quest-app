import { expect, test, type Page, type Route } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlSuccessPayload = Record<string, unknown>;

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => GraphQlSuccessPayload
>;

const adminSession = {
  id: 'cancel-admin-1',
  email: 'cancel-admin@quest.app',
  userName: 'cancel-admin',
  role: 'ADMIN',
} as const;

const userSession = {
  id: 'cancel-user-1',
  email: 'cancel-user@quest.app',
  userName: 'cancel-user',
  role: 'USER',
} as const;

test.describe('form cancel navigation flow', () => {
  test('ADMIN cancels create-user form without sending adminCreateUser and returns to users list', async ({
    page,
  }) => {
    const createRequests: GraphQlBody[] = [];
    const usersRequests: GraphQlBody[] = [];

    await seedSession(page, adminSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      Users: (body) => {
        usersRequests.push(body);

        return {
          usersPage: {
            __typename: 'UserPage',
            items: [
              {
                __typename: 'User',
                id: 'user-cancel-list-1',
                userName: 'Роман',
                email: 'roman@quest.app',
                role: 'USER',
                _count: {
                  __typename: 'UserCount',
                  results: 0,
                  archivedResults: 0,
                  authoredQuests: 0,
                },
              },
            ],
            totalCount: 1,
          },
        };
      },
      AdminCreateUser: (body) => {
        createRequests.push(body);

        return {
          adminCreateUser: {
            __typename: 'User',
            id: 'unexpected-user',
            userName: 'unexpected-user',
            email: 'unexpected@quest.app',
            role: 'USER',
          },
        };
      },
    });

    await page.goto('/users/add', { waitUntil: 'domcontentloaded' });

    await page.getByRole('textbox', { name: 'Имя пользователя' }).fill('  Новый пользователь  ');
    await page.getByRole('textbox', { name: 'Email' }).fill('new-user@quest.app');
    await page.getByRole('textbox', { name: 'Пароль' }).fill('secret-password');
    await page.getByRole('link', { name: 'Отмена' }).click();

    await expect(page).toHaveURL(/\/users$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Пользователи' })
    ).toBeVisible();
    await expect(page.getByText('Роман')).toBeVisible();
    expect(createRequests).toHaveLength(0);
    expect(usersRequests.length).toBeGreaterThanOrEqual(1);
  });

  test('ADMIN cancels edit-user form without sending adminUpdateUser and returns to user card', async ({
    page,
  }) => {
    const updateRequests: GraphQlBody[] = [];
    const userRequests: GraphQlBody[] = [];

    await seedSession(page, adminSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      User: (body) => {
        userRequests.push(body);

        return {
          user: {
            __typename: 'User',
            id: 'user-cancel-701',
            userName: 'Текущий пользователь',
            email: 'current-user@quest.app',
            role: 'USER',
            _count: {
              __typename: 'UserCount',
              results: 1,
              archivedResults: 0,
              authoredQuests: 0,
            },
          },
        };
      },
      QuestResultsPage: () => ({
        questResultsPage: {
          __typename: 'QuestResultPage',
          items: [],
          totalCount: 0,
        },
      }),
      AdminUpdateUser: (body) => {
        updateRequests.push(body);

        return {
          adminUpdateUser: {
            __typename: 'User',
            id: 'user-cancel-701',
            userName: 'unexpected-user',
            email: 'unexpected@quest.app',
            role: 'ADMIN',
          },
        };
      },
    });

    await page.goto('/users/user-cancel-701/edit', {
      waitUntil: 'domcontentloaded',
    });

    await expect(
      page.getByRole('heading', { level: 1, name: 'Редактирование пользователя' })
    ).toBeVisible();

    await page.getByRole('textbox', { name: 'Имя пользователя' }).fill('  Изменённое имя  ');
    await page.getByRole('textbox', { name: 'Email' }).fill('edited-user@quest.app');
    await page.getByRole('link', { name: 'Отмена' }).click();

    await expect(page).toHaveURL(/\/users\/user-cancel-701$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Текущий пользователь' })
    ).toBeVisible();
    await expect(page.getByText('current-user@quest.app')).toBeVisible();
    expect(updateRequests).toHaveLength(0);
    expect(userRequests.length).toBeGreaterThanOrEqual(2);
  });

  test('ADMIN cancels create-quest form without sending questCreate and returns to quests list', async ({
    page,
  }) => {
    const createRequests: GraphQlBody[] = [];
    const questsRequests: GraphQlBody[] = [];

    await seedSession(page, adminSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      Quests: (body) => {
        questsRequests.push(body);

        return {
          questsPage: {
            __typename: 'QuestPage',
            items: [
              {
                __typename: 'Quest',
                id: 'quest-cancel-list-1',
                title: 'Каталоговый квест',
                description: 'Квест остаётся в списке после отмены формы.',
                createdAt: '2026-04-08T11:00:00.000Z',
                isDraft: false,
                author: {
                  __typename: 'User',
                  id: adminSession.id,
                  userName: adminSession.userName,
                },
                _count: {
                  __typename: 'QuestCountOutputType',
                  questions: 1,
                },
              },
            ],
            totalCount: 1,
          },
        };
      },
      QuestCreate: (body) => {
        createRequests.push(body);

        return {
          questCreate: {
            __typename: 'Quest',
            id: 'unexpected-quest',
            title: 'unexpected quest',
            description: 'unexpected description',
            createdAt: '2026-04-08T11:00:00.000Z',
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
        };
      },
    });

    await page.goto('/quests/add', { waitUntil: 'domcontentloaded' });

    await page.getByRole('textbox', { name: 'Название' }).fill('  Новый квест  ');
    await page
      .getByRole('textbox', { name: 'Описание' })
      .fill('Описание несохранённого квеста');
    await page.getByRole('link', { name: 'Отмена' }).click();

    await expect(page).toHaveURL(/\/quests$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Квесты' })
    ).toBeVisible();
    await expect(page.getByText('Каталоговый квест')).toBeVisible();
    expect(createRequests).toHaveLength(0);
    expect(questsRequests.length).toBeGreaterThanOrEqual(1);
  });

  test('ADMIN cancels edit-quest form without sending questUpdate and returns to quest card', async ({
    page,
  }) => {
    const updateRequests: GraphQlBody[] = [];
    const questRequests: GraphQlBody[] = [];

    await seedSession(page, adminSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      Quest: (body) => {
        questRequests.push(body);

        return {
          quest: {
            __typename: 'Quest',
            id: 'quest-cancel-901',
            title: 'Редактируемый квест',
            description: 'Актуальное описание квеста.',
            createdAt: '2026-04-08T12:00:00.000Z',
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
        };
      },
      Questions: () => ({
        questions: [],
      }),
      Answers: () => ({
        answers: [],
      }),
      QuestPassStatus: () => ({
        questPassStatus: {
          __typename: 'QuestPassStatusDto',
          questId: 'quest-cancel-901',
          canStart: false,
          status: 'DRAFT_ADMIN_PREVIEW',
          persistedOnComplete: false,
          existingResultId: null,
        },
      }),
      QuestCardResultsPage: () => ({
        questResultsPage: {
          __typename: 'QuestResultPage',
          items: [],
          totalCount: 0,
        },
      }),
      QuestUpdate: (body) => {
        updateRequests.push(body);

        return {
          questUpdate: {
            __typename: 'Quest',
            id: 'quest-cancel-901',
            title: 'unexpected quest update',
            description: 'unexpected quest update',
            createdAt: '2026-04-08T12:00:00.000Z',
            isDraft: false,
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
        };
      },
    });

    await page.goto('/quests/quest-cancel-901/edit', {
      waitUntil: 'domcontentloaded',
    });

    await expect(
      page.getByRole('heading', { level: 1, name: 'Редактирование квеста' })
    ).toBeVisible();

    await page.getByRole('textbox', { name: 'Название' }).fill('  Несохранённый квест  ');
    await page
      .getByRole('textbox', { name: 'Описание' })
      .fill('Несохранённое описание');
    await page.getByRole('link', { name: 'Отмена' }).click();

    await expect(page).toHaveURL(/\/quests\/quest-cancel-901$/);
    await expect(
      page.getByRole('heading', { level: 2, name: 'Редактируемый квест' })
    ).toBeVisible();
    await expect(page.getByText('Актуальное описание квеста.')).toBeVisible();
    expect(updateRequests).toHaveLength(0);
    expect(questRequests.length).toBeGreaterThanOrEqual(2);
  });

  test('USER cancels password-change form without sending changeMyPassword and returns to profile', async ({
    page,
  }) => {
    const changePasswordRequests: GraphQlBody[] = [];
    const profileRequests: GraphQlBody[] = [];

    await seedSession(page, userSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      MyQuestTotalResults: (body) => {
        profileRequests.push(body);

        return {
          myQuestTotalResults: [],
        };
      },
      ChangeMyPassword: (body) => {
        changePasswordRequests.push(body);

        return {
          changeMyPassword: true,
        };
      },
    });

    await page.goto('/profile/password', { waitUntil: 'domcontentloaded' });

    await page
      .getByRole('textbox', { name: 'Текущий пароль', exact: true })
      .fill('old-password');
    await page
      .getByRole('textbox', { name: 'Новый пароль', exact: true })
      .fill('new-password');
    await page
      .getByRole('textbox', { name: 'Повторите новый пароль', exact: true })
      .fill('new-password');
    await page.getByRole('link', { name: 'Отмена' }).click();

    await expect(page).toHaveURL(/\/profile$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' })
    ).toBeVisible();
    expect(changePasswordRequests).toHaveLength(0);
    expect(profileRequests.length).toBeGreaterThanOrEqual(1);
  });
});

async function seedSession(
  page: Page,
  session: typeof adminSession | typeof userSession
): Promise<void> {
  await page.addInitScript((payload) => {
    localStorage.setItem('qa.token', `e2e-${payload.id}-token`);
    localStorage.setItem('qa.me', JSON.stringify(payload));
  }, session);
}

async function mockGraphQl(page: Page, handlers: GraphQlHandlers): Promise<void> {
  await page.route('**/api/graphql', async (route) => {
    const body = route.request().postDataJSON() as GraphQlBody;
    const operationName = body.operationName ?? 'unknown';
    const handler = handlers[operationName];

    if (!handler) {
      await fulfillUnhandled(route, operationName);
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: handler(body),
      }),
    });
  });
}

async function fulfillUnhandled(route: Route, operationName: string): Promise<void> {
  await route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      errors: [
        {
          message: `Unhandled GraphQL operation: ${operationName}`,
        },
      ],
    }),
  });
}
