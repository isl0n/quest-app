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
  id: 'admin-import-recovery-1',
  email: 'admin-import-recovery@quest.app',
  userName: 'admin-import-recovery',
  role: 'ADMIN',
} as const;

const validImportJson = JSON.stringify(
  {
    version: 1,
    quests: [
      {
        title: 'Восстановленный импорт',
        description: 'Квест после повторной успешной загрузки.',
        questions: [
          {
            text: 'Какой импорт считается успешным?',
            answers: [
              { text: 'Повторный', isCorrect: true },
              { text: 'Сломанный', isCorrect: false },
            ],
          },
        ],
      },
    ],
  },
  null,
  2,
);

const invalidImportJson = JSON.stringify(
  {
    version: 1,
    quests: [
      {
        title: '',
        description: '',
        questions: [
          {
            text: 'Пустой заголовок',
            answers: [
              { text: 'Да', isCorrect: true },
              { text: 'Нет', isCorrect: false },
            ],
          },
        ],
      },
    ],
  },
  null,
  2,
);

test.describe('quest import recovery flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
  });

  test('ADMIN recovers from preview and import transport failures and eventually lands on the edit page', async ({
    page,
  }) => {
    const previewRequests: GraphQlBody[] = [];
    const importRequests: GraphQlBody[] = [];
    let previewAttempts = 0;
    let importAttempts = 0;

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      QuestImportPreview: (body) => {
        previewRequests.push(body);
        previewAttempts += 1;

        if (previewAttempts === 1) {
          return {
            __status: 503,
            __errors: [
              {
                message: 'Service unavailable',
              },
            ],
          };
        }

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
                title: 'Восстановленный импорт',
                description: 'Квест после повторной успешной загрузки.',
                questionsCount: 1,
                answersCount: 2,
                correctAnswersCount: 1,
                questions: [
                  {
                    __typename: 'QuestImportPreviewQuestion',
                    text: 'Какой импорт считается успешным?',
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
        importAttempts += 1;

        if (importAttempts === 1) {
          return {
            __status: 500,
            __errors: [
              {
                message: 'Import failed',
              },
            ],
          };
        }

        return {
          questImport: {
            __typename: 'QuestImportPayload',
            importedCount: 1,
            quests: [
              {
                __typename: 'Quest',
                id: 'quest-import-recovery-1',
                title: 'Восстановленный импорт',
                description: 'Квест после повторной успешной загрузки.',
                createdAt: '2026-04-07T08:00:00.000Z',
                isDraft: true,
              },
            ],
          },
        };
      },
      Quest: () => ({
        quest: {
          __typename: 'Quest',
          id: 'quest-import-recovery-1',
          title: 'Восстановленный импорт',
          description: 'Квест после повторной успешной загрузки.',
          createdAt: '2026-04-07T08:00:00.000Z',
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
            id: 'question-import-recovery-1',
            questId: 'quest-import-recovery-1',
            order: 1,
            text: 'Какой импорт считается успешным?',
          },
        ],
      }),
      Answers: () => ({
        answers: [
          {
            __typename: 'Answer',
            id: 'answer-import-recovery-1',
            questionId: 'question-import-recovery-1',
            text: 'Повторный',
            isCorrect: true,
          },
          {
            __typename: 'Answer',
            id: 'answer-import-recovery-2',
            questionId: 'question-import-recovery-1',
            text: 'Сломанный',
            isCorrect: false,
          },
        ],
      }),
    });

    await page.goto('/quests/import');

    await page.getByTestId('quest-import-file-input').setInputFiles({
      name: 'quest-import-recovery.json',
      mimeType: 'application/json',
      buffer: Buffer.from(validImportJson, 'utf8'),
    });

    await page.getByTestId('quest-import-preview-button').click();

    await expect(page.getByTestId('quest-import-action-error')).toContainText(
      '503 Service Unavailable',
    );
    await expect(page.getByTestId('quest-import-preview-result')).toHaveCount(0);

    await page.getByTestId('quest-import-preview-button').click();

    await expect(page.getByTestId('quest-import-preview-result')).toBeVisible();
    await expect(
      page.getByTestId('quest-import-preview-status-title'),
    ).toHaveText('Файл готов к импорту');
    await expect(page.getByTestId('quest-import-action-error')).toHaveCount(0);

    await page.getByTestId('quest-import-submit-button').click();

    await expect(page.getByTestId('quest-import-action-error')).toContainText(
      '500 Internal Server Error',
    );
    await expect(page).toHaveURL(/\/quests\/import$/);
    await expect(page.getByTestId('quest-import-preview-result')).toBeVisible();
    await expect(page.getByTestId('quest-import-submit-button')).toBeEnabled();

    await page.getByTestId('quest-import-submit-button').click();

    await expect(page).toHaveURL(/\/quests\/quest-import-recovery-1\/edit$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Редактирование квеста' }),
    ).toBeVisible();

    expect(previewRequests).toHaveLength(2);
    expect(previewRequests[0]?.variables?.['input']).toEqual({
      content: validImportJson,
    });
    expect(previewRequests[1]?.variables?.['input']).toEqual({
      content: validImportJson,
    });

    expect(importRequests).toHaveLength(2);
    expect(importRequests[0]?.variables?.['input']).toEqual({
      content: validImportJson,
    });
    expect(importRequests[1]?.variables?.['input']).toEqual({
      content: validImportJson,
    });
  });

  test('ADMIN replaces an invalid import file with a valid one and successfully imports after the next preview', async ({
    page,
  }) => {
    const previewRequests: GraphQlBody[] = [];
    const importRequests: GraphQlBody[] = [];

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      QuestImportPreview: (body) => {
        previewRequests.push(body);

        const input = body.variables?.['input'] as
          | { content?: string }
          | undefined;

        if (input?.content === invalidImportJson) {
          return {
            questImportPreview: {
              __typename: 'QuestImportPreviewPayload',
              valid: false,
              questsCount: 1,
              questionsCount: 1,
              answersCount: 2,
              errors: [
                {
                  __typename: 'QuestImportIssue',
                  code: 'EMPTY_QUEST_TITLE',
                  message: 'Quest title must not be empty',
                  path: '$.quests[0].title',
                },
              ],
              warnings: [],
              preview: [
                {
                  __typename: 'QuestImportPreviewQuest',
                  title: '',
                  description: '',
                  questionsCount: 1,
                  answersCount: 2,
                  correctAnswersCount: 1,
                  questions: [
                    {
                      __typename: 'QuestImportPreviewQuestion',
                      text: 'Пустой заголовок',
                      answersCount: 2,
                      correctAnswersCount: 1,
                    },
                  ],
                },
              ],
            },
          };
        }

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
                title: 'Восстановленный импорт',
                description: 'Квест после повторной успешной загрузки.',
                questionsCount: 1,
                answersCount: 2,
                correctAnswersCount: 1,
                questions: [
                  {
                    __typename: 'QuestImportPreviewQuestion',
                    text: 'Какой импорт считается успешным?',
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
                id: 'quest-import-recovery-2',
                title: 'Восстановленный импорт',
                description: 'Квест после повторной успешной загрузки.',
                createdAt: '2026-04-07T08:10:00.000Z',
                isDraft: true,
              },
            ],
          },
        };
      },
      Quest: () => ({
        quest: {
          __typename: 'Quest',
          id: 'quest-import-recovery-2',
          title: 'Восстановленный импорт',
          description: 'Квест после повторной успешной загрузки.',
          createdAt: '2026-04-07T08:10:00.000Z',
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
            id: 'question-import-recovery-2',
            questId: 'quest-import-recovery-2',
            order: 1,
            text: 'Какой импорт считается успешным?',
          },
        ],
      }),
      Answers: () => ({
        answers: [
          {
            __typename: 'Answer',
            id: 'answer-import-recovery-3',
            questionId: 'question-import-recovery-2',
            text: 'Повторный',
            isCorrect: true,
          },
          {
            __typename: 'Answer',
            id: 'answer-import-recovery-4',
            questionId: 'question-import-recovery-2',
            text: 'Сломанный',
            isCorrect: false,
          },
        ],
      }),
    });

    await page.goto('/quests/import');

    await page.getByTestId('quest-import-file-input').setInputFiles({
      name: 'quest-import-invalid.json',
      mimeType: 'application/json',
      buffer: Buffer.from(invalidImportJson, 'utf8'),
    });

    await page.getByTestId('quest-import-preview-button').click();

    await expect(page.getByTestId('quest-import-preview-result')).toBeVisible();
    await expect(
      page.getByTestId('quest-import-preview-status-title'),
    ).toHaveText('Пока есть ошибки');
    await expect(
      page.getByText('Название квеста не должно быть пустым.'),
    ).toBeVisible();
    await expect(page.getByTestId('quest-import-submit-button')).toBeDisabled();

    await page.getByTestId('quest-import-file-input').setInputFiles({
      name: 'quest-import-valid.json',
      mimeType: 'application/json',
      buffer: Buffer.from(validImportJson, 'utf8'),
    });

    await expect(page.getByText('quest-import-valid.json')).toBeVisible();
    await expect(page.getByTestId('quest-import-preview-result')).toHaveCount(0);

    await page.getByTestId('quest-import-preview-button').click();

    await expect(
      page.getByTestId('quest-import-preview-status-title'),
    ).toHaveText('Файл готов к импорту');
    await expect(
      page.getByText('Название квеста не должно быть пустым.'),
    ).toHaveCount(0);
    await expect(page.getByTestId('quest-import-submit-button')).toBeEnabled();

    await page.getByTestId('quest-import-submit-button').click();

    await expect(page).toHaveURL(/\/quests\/quest-import-recovery-2\/edit$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Редактирование квеста' }),
    ).toBeVisible();

    expect(previewRequests).toHaveLength(2);
    expect(previewRequests[0]?.variables?.['input']).toEqual({
      content: invalidImportJson,
    });
    expect(previewRequests[1]?.variables?.['input']).toEqual({
      content: validImportJson,
    });

    expect(importRequests).toHaveLength(1);
    expect(importRequests[0]?.variables?.['input']).toEqual({
      content: validImportJson,
    });
  });
});

async function seedAdminSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-import-recovery-token');
    localStorage.setItem('qa.me', JSON.stringify(session));
  }, adminSession);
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
