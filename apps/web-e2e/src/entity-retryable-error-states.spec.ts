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
  id: 'admin-retry-entity',
  email: 'admin-retry@quest.app',
  userName: 'admin-retry',
  role: 'ADMIN',
} as const;

const userSession = {
  id: 'user-retry-entity',
  email: 'user-retry@quest.app',
  userName: 'user-retry',
  role: 'USER',
} as const;

const quest = {
  id: 'quest-retry-1',
  title: 'Сбой и восстановление',
  description: 'Квест для проверки retry на entity-страницах.',
  createdAt: '2026-04-07T10:15:00.000Z',
  isDraft: false,
  author: {
    id: 'author-retry-1',
    userName: 'Лада',
    email: 'lada@quest.app',
  },
  _count: {
    questions: 2,
  },
} as const;

const user = {
  id: 'user-retry-1',
  userName: 'Спутник',
  email: 'sputnik@quest.app',
  role: 'USER',
  _count: {
    results: 1,
    archivedResults: 0,
    authoredQuests: 0,
  },
} as const;

test.describe('entity retryable error states flow', () => {
  test('ADMIN retries user-card load after an initial failure and recovers the page', async ({
    page,
  }) => {
    const userRequests: GraphQlBody[] = [];
    const activeResultsRequests: GraphQlBody[] = [];
    let shouldFailUser = true;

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

        if (shouldFailUser) {
          shouldFailUser = false;
          return {
            __errors: [
              {
                message: 'Карточка пользователя временно недоступна.',
              },
            ],
          };
        }

        return {
          user: {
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
          },
        };
      },
      UserActiveResultsPage: (body) => {
        activeResultsRequests.push(body);

        return {
          userActiveResultsPage: {
            __typename: 'QuestResultPage',
            items: [
              {
                __typename: 'QuestResult',
                id: 'result-retry-1',
                completedAt: '2026-04-07T10:20:00.000Z',
                score: 8,
                questId: quest.id,
                quest: {
                  __typename: 'Quest',
                  id: quest.id,
                  title: quest.title,
                },
              },
            ],
            totalCount: 1,
          },
        };
      },
    });

    await page.goto(`/users/${user.id}`);

    await expect(page.getByText('Не удалось загрузить пользователя')).toBeVisible();
    await expect(page.getByText('Карточка пользователя временно недоступна.')).toBeVisible();

    await page.getByRole('button', { name: 'Повторить' }).click();

    await expect(
      page.getByRole('heading', { level: 1, name: user.userName })
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { level: 2, name: 'Активные результаты' })
    ).toBeVisible();
    expect(userRequests).toHaveLength(2);
    expect(activeResultsRequests.length).toBeGreaterThanOrEqual(1);
  });

  test('ADMIN retries quest-card load after an initial failure and recovers the page', async ({
    page,
  }) => {
    const questRequests: GraphQlBody[] = [];
    const resultsRequests: GraphQlBody[] = [];
    let shouldFailQuest = true;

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

        if (shouldFailQuest) {
          shouldFailQuest = false;
          return {
            __errors: [
              {
                message: 'Карточка квеста временно недоступна.',
              },
            ],
          };
        }

        return {
          quest: {
            __typename: 'Quest',
            id: quest.id,
            title: quest.title,
            description: quest.description,
            createdAt: quest.createdAt,
            isDraft: quest.isDraft,
            author: {
              __typename: 'User',
              id: quest.author.id,
              userName: quest.author.userName,
              email: quest.author.email,
            },
            _count: {
              __typename: 'QuestCountOutputType',
              questions: quest._count.questions,
            },
          },
        };
      },
      QuestPassStatus: () => ({
        questPassStatus: {
          __typename: 'QuestPassStatusDto',
          questId: quest.id,
          canStart: true,
          status: 'AVAILABLE',
          persistedOnComplete: true,
          existingResultId: null,
        },
      }),
      QuestCardResultsPage: (body) => {
        resultsRequests.push(body);

        return {
          questResultsPage: {
            __typename: 'QuestResultPage',
            items: [
              {
                __typename: 'QuestResult',
                id: 'quest-card-result-1',
                completedAt: '2026-04-07T10:25:00.000Z',
                score: 9,
                questId: quest.id,
                user: {
                  __typename: 'User',
                  id: user.id,
                  userName: user.userName,
                },
              },
            ],
            totalCount: 1,
          },
        };
      },
    });

    await page.goto(`/quests/${quest.id}`);

    await expect(page.getByText('Не удалось загрузить квест')).toBeVisible();
    await expect(page.getByText('Карточка квеста временно недоступна.')).toBeVisible();

    await page.getByRole('button', { name: 'Повторить' }).click();

    await expect(
      page.getByRole('heading', { level: 2, name: quest.title })
    ).toBeVisible();
    await expect(page.getByText('Данные квеста')).toBeVisible();
    expect(questRequests).toHaveLength(2);
    expect(resultsRequests.length).toBeGreaterThanOrEqual(1);
  });

  test('ADMIN retries quest-edit load after an initial failure and recovers the editor page', async ({
    page,
  }) => {
    const questRequests: GraphQlBody[] = [];
    const questionsRequests: GraphQlBody[] = [];
    let shouldFailQuest = true;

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

        if (shouldFailQuest) {
          shouldFailQuest = false;
          return {
            __errors: [
              {
                message: 'Редактор квеста временно недоступен.',
              },
            ],
          };
        }

        return {
          quest: {
            __typename: 'Quest',
            id: quest.id,
            title: quest.title,
            description: quest.description,
            createdAt: quest.createdAt,
            isDraft: true,
            author: {
              __typename: 'User',
              id: quest.author.id,
              userName: quest.author.userName,
              email: quest.author.email,
            },
          },
        };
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
      Answers: () => ({
        answersPage: {
          __typename: 'AnswerPage',
          items: [],
          totalCount: 0,
        },
      }),
    });

    await page.goto(`/quests/${quest.id}/edit`);

    await expect(page.getByText('Не удалось загрузить квест')).toBeVisible();
    await expect(page.getByText('Редактор квеста временно недоступен.')).toBeVisible();

    await page.getByRole('button', { name: 'Повторить' }).click();

    await expect(
      page.getByRole('textbox', { name: 'Название' })
    ).toHaveValue(quest.title);
    await expect(page.getByText('Основные данные')).toBeVisible();
    expect(questRequests).toHaveLength(2);
    expect(questionsRequests.length).toBeGreaterThanOrEqual(1);
  });

  test('USER retries quest-play load after an initial failure and recovers the passing page', async ({
    page,
  }) => {
    const passStatusRequests: GraphQlBody[] = [];
    let shouldFailPassStatus = true;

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

        if (shouldFailPassStatus) {
          shouldFailPassStatus = false;
          return {
            __errors: [
              {
                message: 'Не удалось подготовить прохождение.',
              },
            ],
          };
        }

        return {
          questPassStatus: {
            __typename: 'QuestPassStatusDto',
            questId: quest.id,
            canStart: true,
            status: 'AVAILABLE',
            persistedOnComplete: true,
            existingResultId: null,
          },
        };
      },
      QuestForPass: () => ({
        questForPass: {
          __typename: 'QuestForPassDto',
          id: quest.id,
          title: quest.title,
          description: quest.description,
          questions: [
            {
              __typename: 'QuestionForPassDto',
              id: 'play-question-1',
              order: 1,
              text: 'Какой сектор открыт?',
              multiCorrect: false,
              answers: [
                {
                  __typename: 'AnswerForPassDto',
                  id: 'play-answer-1',
                  text: 'Орбита',
                },
                {
                  __typename: 'AnswerForPassDto',
                  id: 'play-answer-2',
                  text: 'Док',
                },
              ],
            },
          ],
        },
      }),
    });

    await page.goto(`/quests/${quest.id}/play`);

    await expect(
      page.getByText('Не удалось загрузить данные для прохождения')
    ).toBeVisible();
    await expect(page.getByText('Не удалось подготовить прохождение.')).toBeVisible();

    await page.getByRole('button', { name: 'Повторить' }).click();

    await expect(
      page.getByRole('heading', { level: 2, name: quest.title })
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { level: 3, name: 'Вопросы' })
    ).toBeVisible();
    expect(passStatusRequests).toHaveLength(2);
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
