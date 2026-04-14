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
    };

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => GraphQlHandlerResult
>;

const adminSession = {
  id: 'admin-not-found-recovery',
  email: 'admin-not-found@quest.app',
  userName: 'admin-not-found',
  role: 'ADMIN',
} as const;

const userSession = {
  id: 'user-not-found-recovery',
  email: 'user-not-found@quest.app',
  userName: 'user-not-found',
  role: 'USER',
} as const;

const fallbackQuest = {
  id: 'quest-recovery-1',
  title: 'Орбитальный маршрут',
  description: 'Возврат к рабочему каталогу после not-found.',
  createdAt: '2026-04-07T09:15:00.000Z',
  author: {
    id: 'author-recovery-1',
    userName: 'Ирина',
    email: 'irina@quest.app',
  },
  _count: {
    questions: 3,
  },
} as const;

const fallbackUser = {
  id: 'user-recovery-1',
  userName: 'Космонавт',
  email: 'cosmonaut@quest.app',
  role: 'USER',
  _count: {
    results: 0,
    archivedResults: 0,
    authoredQuests: 0,
  },
} as const;

test.describe('entity not-found recovery flow', () => {
  test('ADMIN returns to users list from user-card not-found state', async ({
    page,
  }) => {
    const usersRequests: GraphQlBody[] = [];
    const userRequests: GraphQlBody[] = [];
    const activeResultsRequests: GraphQlBody[] = [];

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

        return notFoundError('Пользователь не найден');
      },
      UserActiveResultsPage: (body) => {
        activeResultsRequests.push(body);

        return {
          userActiveResultsPage: {
            __typename: 'QuestResultPage',
            items: [],
            totalCount: 0,
          },
        };
      },
      Users: (body) => {
        usersRequests.push(body);

        return {
          usersPage: {
            __typename: 'UserPage',
            items: [
              {
                __typename: 'User',
                id: fallbackUser.id,
                userName: fallbackUser.userName,
                email: fallbackUser.email,
                role: fallbackUser.role,
              },
            ],
            totalCount: 1,
          },
        };
      },
    });

    await page.goto('/users/user-missing-404');

    await expect(page.getByText('Пользователь не найден')).toBeVisible();
    await page.getByRole('link', { name: 'К списку пользователей' }).click();

    await expect(page).toHaveURL(/\/users$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Пользователи' })
    ).toBeVisible();
    await expect(page.getByText(fallbackUser.userName)).toBeVisible();
    expect(userRequests).toHaveLength(1);
    expect(activeResultsRequests).toHaveLength(1);
    expect(usersRequests).toHaveLength(1);
  });

  test('ADMIN returns to users list from user-edit not-found state', async ({
    page,
  }) => {
    const usersRequests: GraphQlBody[] = [];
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

        return notFoundError('Пользователь не найден');
      },
      Users: (body) => {
        usersRequests.push(body);

        return {
          usersPage: {
            __typename: 'UserPage',
            items: [
              {
                __typename: 'User',
                id: fallbackUser.id,
                userName: fallbackUser.userName,
                email: fallbackUser.email,
                role: fallbackUser.role,
              },
            ],
            totalCount: 1,
          },
        };
      },
    });

    await page.goto('/users/user-missing-404/edit');

    await expect(page.getByText('Пользователь не найден')).toBeVisible();
    await page.getByRole('link', { name: 'К списку пользователей' }).click();

    await expect(page).toHaveURL(/\/users$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Пользователи' })
    ).toBeVisible();
    await expect(page.getByText(fallbackUser.userName)).toBeVisible();
    expect(userRequests).toHaveLength(1);
    expect(usersRequests).toHaveLength(1);
  });

  test('ADMIN returns to quests list from quest-card not-found state', async ({
    page,
  }) => {
    const questsRequests: GraphQlBody[] = [];
    const questRequests: GraphQlBody[] = [];
    const questResultsRequests: GraphQlBody[] = [];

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

        return notFoundError('Квест не найден');
      },
      QuestCardResultsPage: (body) => {
        questResultsRequests.push(body);

        return {
          questResultsPage: {
            __typename: 'QuestResultPage',
            items: [],
            totalCount: 0,
          },
        };
      },
      Quests: (body) => {
        questsRequests.push(body);

        return {
          questsPage: {
            __typename: 'QuestPage',
            items: [
              {
                __typename: 'Quest',
                id: fallbackQuest.id,
                title: fallbackQuest.title,
                description: fallbackQuest.description,
                createdAt: fallbackQuest.createdAt,
                isDraft: false,
                author: {
                  __typename: 'User',
                  id: fallbackQuest.author.id,
                  userName: fallbackQuest.author.userName,
                },
                _count: {
                  __typename: 'QuestCountOutputType',
                  questions: fallbackQuest._count.questions,
                },
              },
            ],
            totalCount: 1,
          },
        };
      },
    });

    await page.goto('/quests/quest-missing-404');

    await expect(page.getByText('Квест не найден')).toBeVisible();
    await page.getByRole('link', { name: 'К списку квестов' }).click();

    await expect(page).toHaveURL(/\/quests$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Квесты' })
    ).toBeVisible();
    await expect(page.getByText(fallbackQuest.title)).toBeVisible();
    expect(questRequests).toHaveLength(1);
    expect(questResultsRequests).toHaveLength(1);
    expect(questsRequests).toHaveLength(1);
  });

  test('ADMIN returns to quests list from quest-edit not-found state', async ({
    page,
  }) => {
    const questsRequests: GraphQlBody[] = [];
    const questRequests: GraphQlBody[] = [];
    const questionsRequests: GraphQlBody[] = [];
    const answersRequests: GraphQlBody[] = [];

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

        return notFoundError('Квест не найден');
      },
      Questions: (body) => {
        questionsRequests.push(body);

        return {
          questionsPage: {
            __typename: 'QuestionPage',
            items: [],
            totalCount: 0,
          },
        };
      },
      Answers: (body) => {
        answersRequests.push(body);

        return {
          answersPage: {
            __typename: 'AnswerPage',
            items: [],
            totalCount: 0,
          },
        };
      },
      Quests: (body) => {
        questsRequests.push(body);

        return {
          questsPage: {
            __typename: 'QuestPage',
            items: [
              {
                __typename: 'Quest',
                id: fallbackQuest.id,
                title: fallbackQuest.title,
                description: fallbackQuest.description,
                createdAt: fallbackQuest.createdAt,
                isDraft: false,
                author: {
                  __typename: 'User',
                  id: fallbackQuest.author.id,
                  userName: fallbackQuest.author.userName,
                },
                _count: {
                  __typename: 'QuestCountOutputType',
                  questions: fallbackQuest._count.questions,
                },
              },
            ],
            totalCount: 1,
          },
        };
      },
    });

    await page.goto('/quests/quest-missing-404/edit');

    await expect(page.getByText('Квест не найден')).toBeVisible();
    await page.getByRole('link', { name: 'К списку квестов' }).click();

    await expect(page).toHaveURL(/\/quests$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Квесты' })
    ).toBeVisible();
    await expect(page.getByText(fallbackQuest.title)).toBeVisible();
    expect(questRequests).toHaveLength(1);
    expect(questionsRequests).toHaveLength(1);
    expect(answersRequests).toHaveLength(0);
    expect(questsRequests).toHaveLength(1);
  });

  test('USER returns to quests list from quest-play not-found state', async ({
    page,
  }) => {
    const questsRequests: GraphQlBody[] = [];
    const passStatusRequests: GraphQlBody[] = [];

    await seedSession(page, userSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      QuestPassStatus: (body) => {
        passStatusRequests.push(body);

        return notFoundError('Квест не найден');
      },
      Quests: (body) => {
        questsRequests.push(body);

        return {
          questsPage: {
            __typename: 'QuestPage',
            items: [
              {
                __typename: 'Quest',
                id: fallbackQuest.id,
                title: fallbackQuest.title,
                description: fallbackQuest.description,
                createdAt: fallbackQuest.createdAt,
                isDraft: false,
                author: {
                  __typename: 'User',
                  id: fallbackQuest.author.id,
                  userName: fallbackQuest.author.userName,
                },
                _count: {
                  __typename: 'QuestCountOutputType',
                  questions: fallbackQuest._count.questions,
                },
              },
            ],
            totalCount: 1,
          },
        };
      },
    });

    await page.goto('/quests/quest-missing-404/play');

    await expect(page.getByText('Квест не найден')).toBeVisible();
    await page.getByRole('link', { name: 'К списку квестов' }).click();

    await expect(page).toHaveURL(/\/quests$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Квесты' })
    ).toBeVisible();
    await expect(page.getByText(fallbackQuest.title)).toBeVisible();
    expect(passStatusRequests).toHaveLength(1);
    expect(questsRequests).toHaveLength(1);
  });
});

function notFoundError(message: string): GraphQlHandlerResult {
  return {
    __errors: [
      {
        message,
        extensions: {
          code: 'NOT_FOUND',
        },
      },
    ],
  };
}

async function seedSession(
  page: Page,
  session: typeof adminSession | typeof userSession
): Promise<void> {
  await page.addInitScript((payload) => {
    localStorage.setItem('qa.token', `e2e-${payload.id}-token`);
    localStorage.setItem('qa.me', JSON.stringify(payload));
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

    const result = handlers[operationName](body);

    if ('__errors' in result) {
      await route.fulfill({
        status: 200,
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
