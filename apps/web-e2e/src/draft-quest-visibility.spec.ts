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

const userSession = {
  id: 'draft-user-1',
  email: 'draft-user@quest.app',
  userName: 'draft-player',
  role: 'USER',
} as const;

const adminSession = {
  id: 'draft-admin-1',
  email: 'draft-admin@quest.app',
  userName: 'draft-admin',
  role: 'ADMIN',
} as const;

const draftQuest = {
  id: 'quest-draft-501',
  title: 'Черновой маршрут',
  description: 'Предпросмотр квеста до публикации.',
  createdAt: '2026-04-06T16:00:00.000Z',
  isDraft: true,
  author: {
    id: adminSession.id,
    userName: adminSession.userName,
    email: adminSession.email,
  },
  _count: {
    questions: 1,
  },
} as const;

const draftQuestion = {
  id: 'question-draft-501',
  questId: draftQuest.id,
  order: 1,
  text: 'Какой шлюз открыт для предпросмотра?',
  multiCorrect: false,
  answers: [
    {
      id: 'answer-draft-501',
      questionId: 'question-draft-501',
      text: 'Тестовый шлюз',
    },
    {
      id: 'answer-draft-502',
      questionId: 'question-draft-501',
      text: 'Боевой шлюз',
    },
  ],
} as const;

const publishedQuest = {
  id: 'quest-published-601',
  title: 'Публичный маршрут',
  description: 'Опубликованный квест для already-completed ветки.',
  createdAt: '2026-04-06T17:00:00.000Z',
  isDraft: false,
  author: {
    id: 'published-author-1',
    userName: 'captain',
    email: 'captain@quest.app',
  },
  _count: {
    questions: 1,
  },
} as const;

test.describe('draft quest visibility flow', () => {
  test('USER sees not-found states for direct draft quest links', async ({
    page,
  }) => {
    const questRequests: GraphQlBody[] = [];
    const passStatusRequests: GraphQlBody[] = [];

    await seedSession(page, userSession);

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      MyQuestTotalResults: () => ({
        myQuestTotalResults: [],
      }),
      Quest: (body) => {
        questRequests.push(body);

        return {
          __errors: [
            {
              message: 'Квест не найден',
              extensions: {
                code: 'NOT_FOUND',
              },
            },
          ],
        };
      },
      QuestPassStatus: (body) => {
        passStatusRequests.push(body);

        return {
          __errors: [
            {
              message: 'Квест не найден',
              extensions: {
                code: 'NOT_FOUND',
              },
            },
          ],
        };
      },
    });

    await page.goto(`/quests/${draftQuest.id}`);

    await expect(page.getByText('Квест не найден')).toBeVisible();
    await expect(
      page.getByText('Проверьте ссылку или вернитесь к списку квестов.')
    ).toBeVisible();

    await page.goto(`/quests/${draftQuest.id}/play`);

    await expect(page.getByText('Квест не найден')).toBeVisible();
    await expect(
      page.getByText('Проверьте ссылку или выберите другой квест.')
    ).toBeVisible();

    expect(questRequests).toHaveLength(1);
    expect(passStatusRequests).toHaveLength(1);
  });

  test('ADMIN sees a draft quest card in preview mode and cannot copy a play link', async ({
    page,
  }) => {
    await seedSession(page, adminSession);

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      MyQuestTotalResults: () => ({
        myQuestTotalResults: [],
      }),
      Quest: () => ({
        quest: {
          __typename: 'Quest',
          ...draftQuest,
          author: {
            __typename: 'User',
            ...draftQuest.author,
          },
          _count: {
            __typename: 'QuestCountOutputType',
            questions: draftQuest._count.questions,
          },
        },
      }),
      QuestPassStatus: () => ({
        questPassStatus: {
          __typename: 'QuestPassStatusDto',
          questId: draftQuest.id,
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
    });

    await page.goto(`/quests/${draftQuest.id}`);

    await expect(
      page.getByRole('heading', { level: 1, name: draftQuest.title })
    ).toBeVisible();
    await expect(page.getByText('Черновик', { exact: true })).toBeVisible();
    await expect(
      page.getByText(
        'Это черновик. Его можно открыть для просмотра, но результат не сохранится.'
      )
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Предпросмотр' })
    ).toBeDisabled();
    await expect(
      page.getByRole('button', { name: 'Скопировать ссылку для прохождения' })
    ).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: 'Редактировать квест' })
    ).toBeVisible();
  });

  test('ADMIN can preview-pass a draft quest and gets a non-persisted result', async ({
    page,
  }) => {
    const questPassRequests: GraphQlBody[] = [];

    await seedSession(page, adminSession);

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      QuestPassStatus: () => ({
        questPassStatus: {
          __typename: 'QuestPassStatusDto',
          questId: draftQuest.id,
          canStart: true,
          status: 'DRAFT_ADMIN_PREVIEW',
          persistedOnComplete: false,
          existingResultId: null,
        },
      }),
      QuestForPass: () => ({
        questForPass: {
          __typename: 'QuestForPassDto',
          id: draftQuest.id,
          title: draftQuest.title,
          description: draftQuest.description,
          questions: [
            {
              __typename: 'QuestionForPassDto',
              ...draftQuestion,
              answers: draftQuestion.answers.map((answer) => ({
                __typename: 'AnswerForPassDto',
                ...answer,
              })),
            },
          ],
        },
      }),
      QuestPass: (body) => {
        questPassRequests.push(body);

        return {
          questPass: {
            __typename: 'PassQuestPayload',
            persisted: false,
            questResultId: null,
            score: 1,
            total: 1,
          },
        };
      },
      Quest: () => ({
        quest: {
          __typename: 'Quest',
          ...draftQuest,
          author: {
            __typename: 'User',
            ...draftQuest.author,
          },
          _count: {
            __typename: 'QuestCountOutputType',
            questions: draftQuest._count.questions,
          },
        },
      }),
      QuestCardResultsPage: () => ({
        questResultsPage: {
          __typename: 'QuestResultPage',
          items: [],
          totalCount: 0,
        },
      }),
    });

    await page.goto(`/quests/${draftQuest.id}/play`);

    await expect(
      page.getByText(
        'Это предпросмотр черновика. Результат будет показан на экране, но не сохранится.'
      )
    ).toBeVisible();

    await page
      .getByRole('radio', { name: draftQuestion.answers[0].text })
      .check();
    await page.getByRole('button', { name: 'Подтвердить вопрос' }).click();
    await page
      .getByRole('button', { name: 'Завершить и узнать результат' })
      .click();

    await expect(page.locator('.qa-quest-play__result-card')).toContainText(
      '1 / 1'
    );
    await expect(
      page.getByText('Результат не сохранён, потому что вы проходили черновик.')
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Перейти в профиль' })
    ).toHaveCount(0);

    await page.getByRole('link', { name: 'К странице квеста' }).click();

    await page.waitForURL(`**/quests/${draftQuest.id}`);
    await expect(page.getByText('Черновик', { exact: true })).toBeVisible();

    expect(questPassRequests).toHaveLength(1);
    expect(questPassRequests[0]?.variables?.['input']).toEqual({
      questId: draftQuest.id,
      answers: [
        {
          questionId: draftQuestion.id,
          answerId: draftQuestion.answers[0].id,
        },
      ],
    });
  });

  test('USER opening an already-completed published quest play route is sent to the completion state', async ({
    page,
  }) => {
    await seedSession(page, userSession);

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      MyQuestTotalResults: () => ({
        myQuestTotalResults: [],
      }),
      QuestPassStatus: () => ({
        questPassStatus: {
          __typename: 'QuestPassStatusDto',
          questId: publishedQuest.id,
          canStart: false,
          status: 'ALREADY_COMPLETED',
          persistedOnComplete: true,
          existingResultId: 'result-published-601',
        },
      }),
    });

    await page.goto(`/quests/${publishedQuest.id}/play`);

    await expect(page.getByText('Квест уже пройден')).toBeVisible();
    await expect(page.getByText('result-published-601')).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Перейти в профиль' })
    ).toBeVisible();
  });
});

async function seedSession(
  page: Page,
  session: typeof userSession | typeof adminSession
): Promise<void> {
  await page.addInitScript((currentSession) => {
    localStorage.setItem('qa.token', 'e2e-draft-visibility-token');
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
