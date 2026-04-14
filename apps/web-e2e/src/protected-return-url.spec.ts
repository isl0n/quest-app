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
  id: 'return-admin-1',
  email: 'admin-return@quest.app',
  userName: 'return-admin',
  role: 'ADMIN',
} as const;

const userSession = {
  id: 'return-user-1',
  email: 'user-return@quest.app',
  userName: 'return-user',
  role: 'USER',
} as const;

const validImportJson = JSON.stringify(
  {
    version: 1,
    quests: [
      {
        title: 'Return URL import quest',
        description: 'Imported after guest login redirect.',
        questions: [
          {
            text: 'What unlocks the next route?',
            answers: [
              { text: 'Correct answer', isCorrect: true },
              { text: 'Wrong answer', isCorrect: false },
            ],
          },
        ],
      },
    ],
  },
  null,
  2
);

test.describe('protected returnUrl flow', () => {
  test('guest logs in as ADMIN and returns to /quests/import before completing the import flow', async ({
    page,
  }) => {
    const loginRequests: GraphQlBody[] = [];
    const previewRequests: GraphQlBody[] = [];
    const importRequests: GraphQlBody[] = [];

    await mockGraphQl(page, {
      Login: (body) => {
        loginRequests.push(body);

        return {
          login: {
            __typename: 'AuthPayload',
            accessToken: 'e2e-return-admin-token',
          },
        };
      },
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
                title: 'Return URL import quest',
                description: 'Imported after guest login redirect.',
                questionsCount: 1,
                answersCount: 2,
                correctAnswersCount: 1,
                questions: [
                  {
                    __typename: 'QuestImportPreviewQuestion',
                    text: 'What unlocks the next route?',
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
                id: 'quest-return-1',
                title: 'Return URL import quest',
                description: 'Imported after guest login redirect.',
                createdAt: '2026-04-06T12:00:00.000Z',
                isDraft: true,
              },
            ],
          },
        };
      },
      Quest: () => ({
        quest: {
          __typename: 'Quest',
          id: 'quest-return-1',
          title: 'Return URL import quest',
          description: 'Imported after guest login redirect.',
          createdAt: '2026-04-06T12:00:00.000Z',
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
            id: 'question-return-1',
            questId: 'quest-return-1',
            order: 1,
            text: 'What unlocks the next route?',
          },
        ],
      }),
      Answers: () => ({
        answers: [
          {
            __typename: 'Answer',
            id: 'answer-return-1',
            questionId: 'question-return-1',
            text: 'Correct answer',
            isCorrect: true,
          },
          {
            __typename: 'Answer',
            id: 'answer-return-2',
            questionId: 'question-return-1',
            text: 'Wrong answer',
            isCorrect: false,
          },
        ],
      }),
    });

    await page.goto('/quests/import', { waitUntil: 'domcontentloaded' });

    await expect(page).toHaveURL(/\/login\?returnUrl=%2Fquests%2Fimport$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Вход' })
    ).toBeVisible();

    await page.getByLabel('Email').fill(adminSession.email);
    await page.locator('input[autocomplete="current-password"]').fill('admin-password');
    await page.getByRole('button', { name: 'Войти' }).click();

    await expect(page).toHaveURL(/\/quests\/import$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Импорт квестов' })
    ).toBeVisible();

    await page
      .getByTestId('quest-import-file-input')
      .setInputFiles({
        name: 'return-url-import.json',
        mimeType: 'application/json',
        buffer: Buffer.from(validImportJson, 'utf8'),
      });

    await page.getByTestId('quest-import-preview-button').click();

    await expect(page.getByTestId('quest-import-preview-result')).toBeVisible();
    await expect(page.getByText('Return URL import quest')).toBeVisible();

    await page.getByTestId('quest-import-submit-button').click();

    await expect(page).toHaveURL(/\/quests\/quest-return-1\/edit$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Редактирование квеста' })
    ).toBeVisible();

    expect(loginRequests).toHaveLength(1);
    expect(loginRequests[0]?.variables?.['input']).toEqual({
      email: adminSession.email,
      password: 'admin-password',
    });
    expect(previewRequests).toHaveLength(1);
    expect(previewRequests[0]?.variables?.['input']).toEqual({
      content: validImportJson,
    });
    expect(importRequests).toHaveLength(1);
    expect(importRequests[0]?.variables?.['input']).toEqual({
      content: validImportJson,
    });
  });

  test('guest logs in as USER after opening /users and is safely redirected to /profile', async ({
    page,
  }) => {
    const loginRequests: GraphQlBody[] = [];
    const usersRequests: GraphQlBody[] = [];

    await mockGraphQl(page, {
      Login: (body) => {
        loginRequests.push(body);

        return {
          login: {
            __typename: 'AuthPayload',
            accessToken: 'e2e-return-user-token',
          },
        };
      },
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      MyQuestTotalResults: () => ({
        myQuestTotalResults: [],
      }),
      Users: (body) => {
        usersRequests.push(body);

        return {
          usersPage: {
            __typename: 'UserPage',
            items: [],
            totalCount: 0,
          },
        };
      },
    });

    await page.goto('/users', { waitUntil: 'domcontentloaded' });

    await expect(page).toHaveURL(/\/login\?returnUrl=%2Fusers$/);
    await page.getByLabel('Email').fill(userSession.email);
    await page.locator('input[autocomplete="current-password"]').fill('user-password');
    await page.getByRole('button', { name: 'Войти' }).click();

    await expect(page).toHaveURL(/\/profile$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' })
    ).toBeVisible();
    await expect(page.getByText(userSession.userName)).toBeVisible();

    expect(loginRequests).toHaveLength(1);
    expect(loginRequests[0]?.variables?.['input']).toEqual({
      email: userSession.email,
      password: 'user-password',
    });
    expect(usersRequests).toHaveLength(0);
  });
});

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
