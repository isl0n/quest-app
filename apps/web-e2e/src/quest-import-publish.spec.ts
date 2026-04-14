import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => Record<string, unknown>
>;

type QuestionState = {
  id: string;
  questId: string;
  order: number;
  text: string;
};

type AnswerState = {
  id: string;
  questionId: string;
  text: string;
  isCorrect: boolean;
};

const adminSession = {
  id: 'admin-import-publish',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

const validImportJson = JSON.stringify(
  {
    version: 1,
    quests: [
      {
        title: 'Импортированный маршрут',
        description: 'Черновик, который потом будет опубликован.',
        questions: [
          {
            text: 'Какой ответ правильный?',
            answers: [
              { text: 'Первый ответ', isCorrect: true },
              { text: 'Второй ответ', isCorrect: false },
            ],
          },
        ],
      },
    ],
  },
  null,
  2
);

test.describe('quest import publish flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
  });

  test('ADMIN imports a quest package, reviews it in edit mode, and publishes it', async ({
    page,
  }) => {
    const previewRequests: GraphQlBody[] = [];
    const importRequests: GraphQlBody[] = [];
    const updateRequests: GraphQlBody[] = [];

    let questState = {
      id: 'quest-import-701',
      title: 'Импортированный маршрут',
      description: 'Черновик, который потом будет опубликован.',
      createdAt: '2026-04-06T10:30:00.000Z',
      isDraft: true,
      author: {
        id: adminSession.id,
        userName: adminSession.userName,
        email: adminSession.email,
      },
      _count: {
        questions: 1,
      },
    };

    const questions: QuestionState[] = [
      {
        id: 'question-import-701',
        questId: questState.id,
        order: 1,
        text: 'Какой ответ правильный?',
      },
    ];

    const answers: AnswerState[] = [
      {
        id: 'answer-import-701',
        questionId: 'question-import-701',
        text: 'Первый ответ',
        isCorrect: true,
      },
      {
        id: 'answer-import-702',
        questionId: 'question-import-701',
        text: 'Второй ответ',
        isCorrect: false,
      },
    ];

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      QuestImportPreview: (body) => {
        previewRequests.push(body);

        return {
          questImportPreview: {
            __typename: 'QuestImportPreviewPayload',
            valid: true,
            questsCount: 1,
            questionsCount: 1,
            answersCount: 2,
            errors: [],
            warnings: [],
            preview: [
              {
                __typename: 'QuestImportPreviewQuest',
                title: questState.title,
                description: questState.description,
                questionsCount: 1,
                answersCount: 2,
                correctAnswersCount: 1,
                questions: [
                  {
                    __typename: 'QuestImportPreviewQuestion',
                    text: questions[0].text,
                    answersCount: 2,
                    correctAnswersCount: 1,
                  },
                ],
              },
            ],
          },
        };
      },
      QuestImport: (body) => {
        importRequests.push(body);

        return {
          questImport: {
            __typename: 'QuestImportPayload',
            importedCount: 1,
            quests: [
              {
                __typename: 'Quest',
                id: questState.id,
                title: questState.title,
                description: questState.description,
                createdAt: questState.createdAt,
                isDraft: questState.isDraft,
              },
            ],
          },
        };
      },
      Quest: () => ({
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
            questions: questState._count.questions,
          },
        },
      }),
      Questions: () => ({
        questions: questions.map((question) => ({
          __typename: 'Question',
          id: question.id,
          questId: question.questId,
          order: question.order,
          text: question.text,
        })),
      }),
      Answers: () => ({
        answers: answers.map((answer) => ({
          __typename: 'Answer',
          id: answer.id,
          questionId: answer.questionId,
          text: answer.text,
          isCorrect: answer.isCorrect,
        })),
      }),
      QuestUpdate: (body) => {
        updateRequests.push(body);

        const input = body.variables?.['input'] as
          | {
              title?: string;
              description?: string;
              isDraft?: boolean;
            }
          | undefined;

        questState = {
          ...questState,
          title: input?.title ?? questState.title,
          description: input?.description ?? questState.description,
          isDraft: input?.isDraft ?? questState.isDraft,
        };

        return {
          questUpdate: {
            __typename: 'Quest',
            id: questState.id,
            title: questState.title,
            description: questState.description,
            createdAt: questState.createdAt,
            isDraft: questState.isDraft,
          },
        };
      },
      QuestPassStatus: (body) => ({
        questPassStatus: {
          __typename: 'QuestPassStatusDto',
          questId: (body.variables?.['id'] as string | undefined) ?? questState.id,
          canStart: true,
          status: questState.isDraft ? 'DRAFT_ADMIN_PREVIEW' : 'AVAILABLE',
          persistedOnComplete: true,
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

    await page.goto('/quests/import');

    await page
      .getByTestId('quest-import-file-input')
      .setInputFiles({
        name: 'quest-import-publish.json',
        mimeType: 'application/json',
        buffer: Buffer.from(validImportJson, 'utf8'),
      });

    await expect(page.getByText('quest-import-publish.json')).toBeVisible();
    await page.getByTestId('quest-import-preview-button').click();

    await expect(page.getByTestId('quest-import-preview-result')).toBeVisible();
    await expect(
      page.getByTestId('quest-import-preview-status-title')
    ).toHaveText('Файл готов к импорту');
    await expect(page.getByText('Импортированный маршрут')).toBeVisible();
    await expect(page.getByText('Какой ответ правильный?')).toBeVisible();

    await page.getByTestId('quest-import-submit-button').click();

    await page.waitForURL(`**/quests/${questState.id}/edit`);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Редактирование квеста' })
    ).toBeVisible();
    await expect(page.getByLabel('Название')).toHaveValue(questState.title);
    await expect(page.getByLabel('Описание')).toHaveValue(questState.description);
    await expect(
      page.getByText('Базовые проверки содержания пройдены')
    ).toBeVisible();
    const importedQuestionRow = questionRowByText(page, 'Какой ответ правильный?');
    await expect(importedQuestionRow).toBeVisible();
    await importedQuestionRow
      .getByRole('button', { name: 'Раскрыть' })
      .click();
    await expect(importedQuestionRow.getByText('Первый ответ')).toBeVisible();
    await expect(importedQuestionRow.getByText('Второй ответ')).toBeVisible();

    await page
      .getByLabel('Название')
      .fill('  Импортированный маршрут — опубликован  ');
    await page
      .getByLabel('Описание')
      .fill('  Обновлённое описание после импорта.  ');
    await page.getByRole('switch', { name: 'Черновик' }).click();
    await page.getByRole('button', { name: 'Сохранить изменения' }).click();

    await page.waitForURL(`**/quests/${questState.id}`);
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Импортированный маршрут — опубликован',
      })
    ).toBeVisible();
    await expect(
      page.getByText('Обновлённое описание после импорта.')
    ).toBeVisible();
    await expect(page.getByText('Черновик', { exact: true })).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: 'Начать' })
    ).toBeVisible();

    expect(previewRequests).toHaveLength(1);
    expect(previewRequests[0]?.variables?.['input']).toEqual({
      content: validImportJson,
    });

    expect(importRequests).toHaveLength(1);
    expect(importRequests[0]?.variables?.['input']).toEqual({
      content: validImportJson,
    });

    expect(updateRequests).toHaveLength(1);
    expect(updateRequests[0]?.variables).toEqual({
      id: questState.id,
      input: {
        title: 'Импортированный маршрут — опубликован',
        description: 'Обновлённое описание после импорта.',
        isDraft: false,
      },
    });
  });
});

async function seedAdminSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-admin-import-publish-token');
    localStorage.setItem('qa.me', JSON.stringify(session));
  }, adminSession);
}

function questionRowByText(page: Page, questionText: string) {
  return page
    .locator('.qa-quest-edit__question-row')
    .filter({ hasText: questionText });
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
