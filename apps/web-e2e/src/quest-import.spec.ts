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
  id: 'admin-1',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

const validImportJson = JSON.stringify(
  {
    version: 1,
    quests: [
      {
        title: 'Quest from file',
        description: 'Loaded via e2e import',
        questions: [
          {
            text: 'Choose the correct answers',
            answers: [
              { text: 'Answer 1', isCorrect: true },
              { text: 'Answer 2', isCorrect: false },
              { text: 'Answer 3', isCorrect: true },
            ],
          },
        ],
      },
    ],
  },
  null,
  2,
);

test.describe('quest import page', () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
  });

  test('ADMIN can preview and import a valid JSON package', async ({ page }) => {
    const previewRequests: GraphQlBody[] = [];
    const importRequests: GraphQlBody[] = [];

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          ...adminSession,
          __typename: 'User',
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
            answersCount: 3,
            errors: [],
            warnings: [],
            preview: [
              {
                __typename: 'QuestImportPreviewQuest',
                title: 'Quest from file',
                description: 'Loaded via e2e import',
                questionsCount: 1,
                answersCount: 3,
                correctAnswersCount: 2,
                questions: [
                  {
                    __typename: 'QuestImportPreviewQuestion',
                    text: 'Choose the correct answers',
                    answersCount: 3,
                    correctAnswersCount: 2,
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
                id: 'quest-101',
                title: 'Quest from file',
                description: 'Loaded via e2e import',
                createdAt: '2026-03-28T10:00:00.000Z',
                isDraft: true,
              },
            ],
          },
        };
      },
      Quest: () => ({
        quest: {
          __typename: 'Quest',
          id: 'quest-101',
          title: 'Quest from file',
          description: 'Loaded via e2e import',
          createdAt: '2026-03-28T10:00:00.000Z',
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
            id: 'question-101',
            questId: 'quest-101',
            order: 1,
            text: 'Choose the correct answers',
          },
        ],
      }),
      Answers: () => ({
        answers: [
          {
            __typename: 'Answer',
            id: 'answer-101',
            questionId: 'question-101',
            text: 'Answer 1',
            isCorrect: true,
          },
          {
            __typename: 'Answer',
            id: 'answer-102',
            questionId: 'question-101',
            text: 'Answer 2',
            isCorrect: false,
          },
          {
            __typename: 'Answer',
            id: 'answer-103',
            questionId: 'question-101',
            text: 'Answer 3',
            isCorrect: true,
          },
        ],
      }),
    });

    await page.goto('/quests/import');

    await page
      .getByTestId('quest-import-file-input')
      .setInputFiles({
        name: 'quest-import-valid.json',
        mimeType: 'application/json',
        buffer: Buffer.from(validImportJson, 'utf8'),
      });

    await expect(page.getByText('quest-import-valid.json')).toBeVisible();
    await expect(page.getByTestId('quest-import-preview-button')).toBeEnabled();

    await page.getByTestId('quest-import-preview-button').click();

    await expect(page.getByTestId('quest-import-preview-result')).toBeVisible();
    await expect(
      page.getByTestId('quest-import-preview-status-title'),
    ).toHaveText('Файл готов к импорту');
    await expect(page.getByText('Quest from file')).toBeVisible();
    await expect(page.getByTestId('quest-import-submit-button')).toBeEnabled();

    await page.getByTestId('quest-import-submit-button').click();

    await page.waitForURL('**/quests/quest-101/edit');

    expect(previewRequests).toHaveLength(1);
    expect(importRequests).toHaveLength(1);
    expect(previewRequests[0]?.variables?.['input']).toEqual({
      content: validImportJson,
    });
    expect(importRequests[0]?.variables?.['input']).toEqual({
      content: validImportJson,
    });
  });

  test('ADMIN can use drag-and-drop and import stays blocked when preview returns errors', async ({
    page,
  }) => {
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          ...adminSession,
          __typename: 'User',
        },
      }),
      QuestImportPreview: () => ({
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
                  text: 'Question 1',
                  answersCount: 2,
                  correctAnswersCount: 1,
                },
              ],
            },
          ],
        },
      }),
    });

    await page.goto('/quests/import');

    await dropJsonFile(page, {
      name: 'quest-import-invalid.json',
      content: JSON.stringify({
        version: 1,
        quests: [
          {
            title: '',
            description: '',
            questions: [
              {
                text: 'Question 1',
                answers: [
                  { text: 'Answer 1', isCorrect: true },
                  { text: 'Answer 2', isCorrect: false },
                ],
              },
            ],
          },
        ],
      }),
    });

    await expect(page.getByText('quest-import-invalid.json')).toBeVisible();

    await page.getByTestId('quest-import-preview-button').click();

    await expect(page.getByTestId('quest-import-preview-result')).toBeVisible();
    await expect(
      page.getByTestId('quest-import-preview-status-title'),
    ).toHaveText('Пока есть ошибки');
    await expect(
      page.getByText('Название квеста не должно быть пустым.'),
    ).toBeVisible();
    await expect(page.getByText('Путь: quests[0].title')).toBeVisible();
    await expect(page.getByTestId('quest-import-submit-button')).toBeDisabled();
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

async function dropJsonFile(
  page: Page,
  file: { name: string; content: string },
): Promise<void> {
  const dataTransfer = await page.evaluateHandle(({ name, content }) => {
    const transfer = new DataTransfer();
    const file = new File([content], name, { type: 'application/json' });
    transfer.items.add(file);
    return transfer;
  }, file);

  await page
    .getByTestId('quest-import-drop-zone')
    .dispatchEvent('drop', { dataTransfer });
}
