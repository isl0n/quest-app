import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => Record<string, unknown>
>;

const userSession = {
  id: 'user-1',
  email: 'user@quest.app',
  userName: 'player-one',
  role: 'USER',
} as const;

const quest = {
  id: 'quest-1',
  title: 'Космический маршрут',
  description: 'Найдите правильный шлюз для старта.',
  createdAt: '2026-03-28T10:00:00.000Z',
  isDraft: false,
  author: {
    id: 'author-1',
    userName: 'captain',
    email: 'captain@quest.app',
  },
  _count: {
    questions: 1,
  },
} as const;

const question = {
  id: 'question-1',
  questId: quest.id,
  order: 1,
  text: 'Какой шлюз ведёт к стартовой площадке?',
  multiCorrect: false,
  answers: [
    {
      id: 'answer-1',
      questionId: 'question-1',
      text: 'Северный шлюз',
    },
    {
      id: 'answer-2',
      questionId: 'question-1',
      text: 'Южный шлюз',
    },
  ],
} as const;

const persistedResult = {
  id: 'result-1',
  completedAt: '2026-03-29T18:00:00.000Z',
  score: 1,
  total: 1,
  questResultId: 'result-1',
} as const;

test.describe('quest pass flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedUserSession(page);
  });

  test('USER can open a quest, pass it, and then see the saved result', async ({
    page,
  }) => {
    const questPassRequests: GraphQlBody[] = [];
    let hasPersistedResult = false;

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      Quests: () => ({
        questsPage: {
          __typename: 'QuestPage',
          items: [
            {
              __typename: 'Quest',
              ...quest,
              author: {
                __typename: 'User',
                id: quest.author.id,
                userName: quest.author.userName,
              },
              _count: {
                __typename: 'QuestCountOutputType',
                questions: quest._count.questions,
              },
            },
          ],
          totalCount: 1,
        },
      }),
      Quest: () => ({
        quest: {
          __typename: 'Quest',
          ...quest,
          author: {
            __typename: 'User',
            ...quest.author,
          },
          _count: {
            __typename: 'QuestCountOutputType',
            questions: quest._count.questions,
          },
        },
      }),
      QuestPassStatus: () => ({
        questPassStatus: {
          __typename: 'QuestPassStatusDto',
          questId: quest.id,
          canStart: !hasPersistedResult,
          status: hasPersistedResult ? 'ALREADY_COMPLETED' : 'AVAILABLE',
          persistedOnComplete: true,
          existingResultId: hasPersistedResult ? persistedResult.id : null,
        },
      }),
      QuestCardResultsPage: () => ({
        questResultsPage: {
          __typename: 'QuestResultPage',
          items: hasPersistedResult
            ? [
                {
                  __typename: 'QuestResult',
                  id: persistedResult.id,
                  completedAt: persistedResult.completedAt,
                  score: persistedResult.score,
                  user: {
                    __typename: 'User',
                    id: userSession.id,
                    userName: userSession.userName,
                    email: userSession.email,
                  },
                },
              ]
            : [],
          totalCount: hasPersistedResult ? 1 : 0,
        },
      }),
      QuestForPass: () => ({
        questForPass: {
          __typename: 'QuestForPassDto',
          id: quest.id,
          title: quest.title,
          description: quest.description,
          questions: [
            {
              __typename: 'QuestionForPassDto',
              ...question,
              answers: question.answers.map((answer) => ({
                __typename: 'AnswerForPassDto',
                ...answer,
              })),
            },
          ],
        },
      }),
      QuestPass: (body) => {
        questPassRequests.push(body);
        hasPersistedResult = true;

        return {
          questPass: {
            __typename: 'PassQuestPayload',
            persisted: true,
            questResultId: persistedResult.questResultId,
            score: persistedResult.score,
            total: persistedResult.total,
          },
        };
      },
      MyQuestTotalResults: () => ({
        myQuestTotalResults: hasPersistedResult
          ? [
              {
                __typename: 'QuestResult',
                id: persistedResult.id,
                completedAt: persistedResult.completedAt,
                score: persistedResult.score,
                questId: quest.id,
                quest: {
                  __typename: 'Quest',
                  title: quest.title,
                },
              },
            ]
          : [],
      }),
    });

    await page.goto('/quests');

    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Квесты',
      }),
    ).toBeVisible();

    await page
      .getByRole('link', {
        name: `Открыть квест «${quest.title}»`,
      })
      .click();

    await page.waitForURL(`**/quests/${quest.id}`);
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: quest.title,
      }),
    ).toBeVisible();
    await expect(page.getByText('Вы ещё не проходили этот квест.')).toBeVisible();

    await page.getByRole('link', { name: 'Начать' }).click();

    await page.waitForURL(`**/quests/${quest.id}/play`);
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: quest.title,
      }),
    ).toBeVisible();

    await page.getByRole('radio', { name: question.answers[0].text }).check();
    await page.getByRole('button', { name: 'Подтвердить вопрос' }).click();

    await expect(page.getByText('Подтверждённые ответы')).toBeVisible();
    await expect(page.getByText(question.answers[0].text)).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Завершить и узнать результат' }),
    ).toBeEnabled();

    await page.getByRole('button', { name: 'Завершить и узнать результат' }).click();

    await expect(page.locator('.qa-quest-play__result-score')).toHaveText('1 / 1');
    await expect(
      page.getByText(
        'Результат сохранён. Его можно посмотреть в профиле вместе с другими прохождениями.',
      ),
    ).toBeVisible();

    await page.getByRole('link', { name: 'К странице квеста' }).click();

    await page.waitForURL(`**/quests/${quest.id}`);
    await expect(
      page.getByRole('heading', { name: 'Ваш последний результат' }),
    ).toBeVisible();
    await expect(page.getByText('Баллы: 1')).toBeVisible();

    await page.goto('/profile');

    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Профиль',
      }),
    ).toBeVisible();
    await expect(page.getByText(quest.title)).toBeVisible();
    await expect(page.getByText('Баллы: 1')).toBeVisible();

    expect(questPassRequests).toHaveLength(1);
    expect(questPassRequests[0]?.variables?.['input']).toEqual({
      questId: quest.id,
      answers: [
        {
          questionId: question.id,
          answerId: question.answers[0].id,
        },
      ],
    });
  });
});

async function seedUserSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-user-token');
    localStorage.setItem('qa.me', JSON.stringify(session));
  }, userSession);
}

async function mockGraphQl(
  page: Page,
  handlers: GraphQlHandlers,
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
