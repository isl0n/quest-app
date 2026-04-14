import { expect, test, type Browser, type Page, type Route } from '@playwright/test';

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

type Session = {
  id: string;
  email: string;
  userName: string;
  role: 'ADMIN' | 'USER';
};

type QuestState = {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  isDraft: boolean;
  author: {
    id: string;
    userName: string;
    email: string;
  };
};

type GraphQlLog = {
  questsRequests: GraphQlBody[];
  questRequests: GraphQlBody[];
  questPassStatusRequests: GraphQlBody[];
  questForPassRequests: GraphQlBody[];
  questUpdateRequests: GraphQlBody[];
};

const adminSession: Session = {
  id: 'admin-publication-visibility',
  email: 'admin-publication@quest.app',
  userName: 'admin-publication',
  role: 'ADMIN',
};

const userSession: Session = {
  id: 'user-publication-visibility',
  email: 'user-publication@quest.app',
  userName: 'user-publication',
  role: 'USER',
};

const baseQuestState: QuestState = {
  id: 'quest-publication-901',
  title: 'Граница публикации',
  description: 'Квест для browser-проверки видимости draft/published состояний.',
  createdAt: '2026-04-07T12:30:00.000Z',
  isDraft: true,
  author: {
    id: adminSession.id,
    userName: adminSession.userName,
    email: adminSession.email,
  },
};

test.describe('quest publication visibility flow', () => {
  test('draft quest stays hidden for USER until ADMIN publishes it', async ({
    browser,
  }) => {
    const questState: QuestState = { ...baseQuestState, isDraft: true };
    const adminLog = createLog();
    const userLog = createLog();
    const admin = await createSessionPage(browser, adminSession, questState, adminLog);
    const user = await createSessionPage(browser, userSession, questState, userLog);

    try {
      await user.page.goto('/quests');
      await expect(user.page.getByText('Квесты не найдены')).toBeVisible();
      await expect(
        user.page.getByRole('button', { name: 'Сбросить фильтры' })
      ).toBeVisible();

      await user.page.goto(`/quests/${questState.id}`);
      await expect(user.page.getByText('Квест не найден')).toBeVisible();

      await user.page.goto(`/quests/${questState.id}/play`);
      await expect(user.page.getByText('Квест не найден')).toBeVisible();

      await admin.page.goto(`/quests/${questState.id}/edit`);
      await expect(
        admin.page.getByRole('heading', { level: 1, name: 'Редактирование квеста' })
      ).toBeVisible();
      await expect(
        admin.page.getByRole('textbox', { name: 'Название' })
      ).toHaveValue(questState.title);

      await expect(
        admin.page.getByText('После сохранения квест останется скрыт для обычных пользователей.')
      ).toBeVisible();

      const draftToggle = admin.page.getByRole('switch', { name: 'Черновик' });
      await expect(draftToggle).toHaveAttribute('aria-checked', 'true');
      await draftToggle.click();
      await admin.page.getByRole('button', { name: 'Сохранить изменения' }).click();

      await expect.poll(() => adminLog.questUpdateRequests.length).toBe(1);
      expect(
        adminLog.questUpdateRequests[0]?.variables?.['input']
      ).toMatchObject({
        isDraft: false,
      });
      await expect.poll(() => questState.isDraft).toBe(false);

      await user.page.goto('/quests');
      await expect(user.page.getByText(questState.title)).toBeVisible();

      await user.page.goto(`/quests/${questState.id}`);
      await expect(
        user.page.getByRole('heading', { level: 2, name: questState.title })
      ).toBeVisible();

      await user.page.goto(`/quests/${questState.id}/play`);
      await expect(
        user.page.getByRole('heading', { level: 2, name: questState.title })
      ).toBeVisible();
      await expect(
        user.page.getByRole('heading', { level: 3, name: 'Вопросы' })
      ).toBeVisible();

      expect(userLog.questsRequests.length).toBeGreaterThanOrEqual(2);
      expect(userLog.questRequests.length).toBeGreaterThanOrEqual(2);
      expect(userLog.questPassStatusRequests.length).toBeGreaterThanOrEqual(2);
      expect(userLog.questForPassRequests.length).toBe(1);
    } finally {
      await admin.context.close();
      await user.context.close();
    }
  });

  test('published quest disappears for USER after ADMIN returns it to draft', async ({
    browser,
  }) => {
    const questState: QuestState = { ...baseQuestState, isDraft: false };
    const adminLog = createLog();
    const userLog = createLog();
    const admin = await createSessionPage(browser, adminSession, questState, adminLog);
    const user = await createSessionPage(browser, userSession, questState, userLog);

    try {
      await user.page.goto('/quests');
      await expect(user.page.getByText(questState.title)).toBeVisible();

      await user.page.goto(`/quests/${questState.id}`);
      await expect(
        user.page.getByRole('heading', { level: 2, name: questState.title })
      ).toBeVisible();

      await admin.page.goto(`/quests/${questState.id}/edit`);
      await expect(
        admin.page.getByRole('heading', { level: 1, name: 'Редактирование квеста' })
      ).toBeVisible();
      await expect(
        admin.page.getByRole('textbox', { name: 'Название' })
      ).toHaveValue(questState.title);

      const draftToggle = admin.page.getByRole('switch', { name: 'Черновик' });
      await expect(draftToggle).toHaveAttribute('aria-checked', 'false');
      await draftToggle.click();
      await admin.page.getByRole('button', { name: 'Сохранить изменения' }).click();

      await expect.poll(() => adminLog.questUpdateRequests.length).toBe(1);
      expect(
        adminLog.questUpdateRequests[0]?.variables?.['input']
      ).toMatchObject({
        isDraft: true,
      });
      await expect.poll(() => questState.isDraft).toBe(true);

      await user.page.goto('/quests');
      await expect(user.page.getByText('Квесты не найдены')).toBeVisible();
      await expect(
        user.page.getByRole('button', { name: 'Сбросить фильтры' })
      ).toBeVisible();

      await user.page.goto(`/quests/${questState.id}`);
      await expect(user.page.getByText('Квест не найден')).toBeVisible();

      await user.page.goto(`/quests/${questState.id}/play`);
      await expect(user.page.getByText('Квест не найден')).toBeVisible();

      expect(userLog.questsRequests.length).toBeGreaterThanOrEqual(2);
      expect(userLog.questRequests.length).toBeGreaterThanOrEqual(2);
      expect(userLog.questPassStatusRequests.length).toBeGreaterThanOrEqual(1);
    } finally {
      await admin.context.close();
      await user.context.close();
    }
  });
});

function createLog(): GraphQlLog {
  return {
    questsRequests: [],
    questRequests: [],
    questPassStatusRequests: [],
    questForPassRequests: [],
    questUpdateRequests: [],
  };
}

async function createSessionPage(
  browser: Browser,
  session: Session,
  questState: QuestState,
  log: GraphQlLog
): Promise<{ context: Awaited<ReturnType<Browser['newContext']>>; page: Page }> {
  const context = await browser.newContext();
  await context.addInitScript((payload) => {
    localStorage.setItem('qa.token', `e2e-${payload.id}-token`);
    localStorage.setItem('qa.me', JSON.stringify(payload));
  }, session);

  const page = await context.newPage();
  await mockGraphQl(page, session, questState, log);

  return { context, page };
}

async function mockGraphQl(
  page: Page,
  session: Session,
  questState: QuestState,
  log: GraphQlLog
): Promise<void> {
  await page.route('**/api/graphql', async (route) => {
    const body = route.request().postDataJSON() as GraphQlBody;
    const operationName = body.operationName;

    if (!operationName) {
      await fulfillUnhandled(route, 'unknown');
      return;
    }

    let result: GraphQlHandlerResult;

    switch (operationName) {
      case 'Me':
        result = {
          me: {
            __typename: 'User',
            ...session,
          },
        };
        break;
      case 'Quests':
        log.questsRequests.push(body);
        result = {
          questsPage: {
            __typename: 'QuestPage',
            items:
              session.role === 'ADMIN' || !questState.isDraft
                ? [
                    {
                      __typename: 'Quest',
                      id: questState.id,
                      title: questState.title,
                      description: questState.description,
                      createdAt: questState.createdAt,
                      isDraft: questState.isDraft,
                      author: {
                        __typename: 'User',
                        id: questState.author.id,
                        userName: questState.author.userName,
                      },
                      _count: {
                        __typename: 'QuestCountOutputType',
                        questions: 1,
                      },
                    },
                  ]
                : [],
            totalCount:
              session.role === 'ADMIN' || !questState.isDraft ? 1 : 0,
          },
        };
        break;
      case 'Quest':
        log.questRequests.push(body);
        result =
          session.role === 'USER' && questState.isDraft
            ? notFoundError('Квест не найден')
            : {
                quest: {
                  __typename: 'Quest',
                  id: questState.id,
                  title: questState.title,
                  description: questState.description,
                  createdAt: questState.createdAt,
                  isDraft: questState.isDraft,
                  author: {
                    __typename: 'User',
                    id: questState.author.id,
                    userName: questState.author.userName,
                    email: questState.author.email,
                  },
                  _count: {
                    __typename: 'QuestCountOutputType',
                    questions: 1,
                  },
                },
              };
        break;
      case 'QuestPassStatus':
        log.questPassStatusRequests.push(body);
        result =
          session.role === 'USER' && questState.isDraft
            ? notFoundError('Квест не найден')
            : {
                questPassStatus: {
                  __typename: 'QuestPassStatusDto',
                  questId: questState.id,
                  canStart: true,
                  status: 'AVAILABLE',
                  persistedOnComplete: true,
                  existingResultId: null,
                },
              };
        break;
      case 'QuestForPass':
        log.questForPassRequests.push(body);
        result =
          session.role === 'USER' && questState.isDraft
            ? notFoundError('Квест не найден')
            : {
                questForPass: {
                  __typename: 'QuestForPassDto',
                  id: questState.id,
                  title: questState.title,
                  description: questState.description,
                  questions: [
                    {
                      __typename: 'QuestionForPassDto',
                      id: 'question-publication-1',
                      order: 1,
                      text: 'Какой режим активен?',
                      multiCorrect: false,
                      answers: [
                        {
                          __typename: 'AnswerForPassDto',
                          id: 'answer-publication-1',
                          text: 'Публикация',
                        },
                        {
                          __typename: 'AnswerForPassDto',
                          id: 'answer-publication-2',
                          text: 'Черновик',
                        },
                      ],
                    },
                  ],
                },
              };
        break;
      case 'QuestCardResultsPage':
        result = {
          questResultsPage: {
            __typename: 'QuestResultPage',
            items: [],
            totalCount: 0,
          },
        };
        break;
      case 'Questions':
        result = {
          questionsPage: {
            __typename: 'QuestionPage',
            items: [
              {
                __typename: 'Question',
                id: 'question-publication-admin-1',
                order: 1,
                text: 'Контрольный вопрос',
                questId: questState.id,
              },
            ],
            totalCount: 1,
          },
        };
        break;
      case 'Answers':
        result = {
          answersPage: {
            __typename: 'AnswerPage',
            items: [
              {
                __typename: 'Answer',
                id: 'answer-publication-admin-1',
                questionId: 'question-publication-admin-1',
                text: 'Контрольный ответ',
                isCorrect: true,
              },
            ],
            totalCount: 1,
          },
        };
        break;
      case 'QuestUpdate': {
        log.questUpdateRequests.push(body);
        const input = body.variables?.['input'] as
          | { isDraft?: boolean; title?: string; description?: string }
          | undefined;

        questState.isDraft = input?.isDraft ?? questState.isDraft;
        questState.title = input?.title ?? questState.title;
        questState.description = input?.description ?? questState.description;

        result = {
          questUpdate: {
            __typename: 'Quest',
            id: questState.id,
            title: questState.title,
            description: questState.description,
            createdAt: questState.createdAt,
            isDraft: questState.isDraft,
            author: {
              __typename: 'User',
              id: questState.author.id,
              userName: questState.author.userName,
              email: questState.author.email,
            },
            _count: {
              __typename: 'QuestCountOutputType',
              questions: 1,
            },
          },
        };
        break;
      }
      default:
        await fulfillUnhandled(route, operationName);
        return;
    }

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
