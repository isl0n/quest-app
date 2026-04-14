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

const contentQuestion = {
  id: 'question-201',
  questId: 'quest-201',
  order: 1,
  text: 'Какой вариант считается верным?',
} as const;

const contentAnswers = [
  {
    id: 'answer-201',
    questionId: contentQuestion.id,
    text: 'Первый',
    isCorrect: true,
  },
  {
    id: 'answer-202',
    questionId: contentQuestion.id,
    text: 'Второй',
    isCorrect: false,
  },
] as const;

test.describe('admin quest create/edit flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
  });

  test('ADMIN creates a draft quest and then publishes edited changes', async ({
    page,
  }) => {
    const createRequests: GraphQlBody[] = [];
    const updateRequests: GraphQlBody[] = [];

    let questState = {
      id: 'quest-201',
      title: 'Космический черновик',
      description: 'Первое описание для админского сценария.',
      createdAt: '2026-03-29T19:00:00.000Z',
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

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      QuestCreate: (body) => {
        createRequests.push(body);

        const input = body.variables?.['input'] as
          | { title?: string; description?: string }
          | undefined;

        questState = {
          ...questState,
          title: input?.title ?? questState.title,
          description: input?.description ?? questState.description,
          isDraft: true,
        };

        return {
          questCreate: {
            __typename: 'Quest',
            id: questState.id,
            title: questState.title,
            description: questState.description,
            createdAt: questState.createdAt,
            isDraft: questState.isDraft,
          },
        };
      },
      QuestUpdate: (body) => {
        updateRequests.push(body);

        const input = body.variables?.['input'] as
          | { title?: string; description?: string; isDraft?: boolean }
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
      QuestPassStatus: () => ({
        questPassStatus: {
          __typename: 'QuestPassStatusDto',
          questId: questState.id,
          canStart: true,
          status: questState.isDraft ? 'DRAFT_ADMIN_PREVIEW' : 'AVAILABLE',
          persistedOnComplete: !questState.isDraft,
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
      Questions: () => ({
        questions: [
          {
            __typename: 'Question',
            id: contentQuestion.id,
            questId: questState.id,
            order: contentQuestion.order,
            text: contentQuestion.text,
          },
        ],
      }),
      Answers: () => ({
        answers: contentAnswers.map((answer) => ({
          __typename: 'Answer',
          ...answer,
        })),
      }),
    });

    await page.goto('/quests/add');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Новый квест' }),
    ).toBeVisible();
    await expect(
      page.getByText('Новый квест сохраняется как черновик. Опубликовать его можно позже.'),
    ).toBeVisible();

    await page.getByLabel('Название').fill('  Космический черновик  ');
    await page
      .getByLabel('Описание')
      .fill('  Первое описание для админского сценария.  ');

    await page.getByRole('button', { name: 'Создать квест' }).click();

    await page.waitForURL(`**/quests/${questState.id}`);

    await expect(
      page.getByRole('heading', { level: 1, name: questState.title }),
    ).toBeVisible();
    await expect(page.getByText(questState.description)).toBeVisible();
    await expect(page.getByText('Черновик', { exact: true })).toBeVisible();

    await page.getByRole('link', { name: 'Редактировать квест' }).click();

    await page.waitForURL(`**/quests/${questState.id}/edit`);

    await expect(
      page.getByRole('heading', { level: 1, name: 'Редактирование квеста' }),
    ).toBeVisible();
    await expect(page.getByLabel('Название')).toHaveValue(questState.title);
    await expect(page.getByLabel('Описание')).toHaveValue(questState.description);
    await expect(
      page.getByText('Базовые проверки содержания пройдены'),
    ).toBeVisible();

    await page.getByLabel('Название').fill('  Космический маршрут  ');
    await page
      .getByLabel('Описание')
      .fill('  Обновлённое описание для опубликованного квеста.  ');
    await page.getByRole('switch', { name: 'Черновик' }).click();

    await page.getByRole('button', { name: 'Сохранить изменения' }).click();

    await page.waitForURL(`**/quests/${questState.id}`);

    await expect(
      page.getByRole('heading', { level: 1, name: 'Космический маршрут' }),
    ).toBeVisible();
    await expect(
      page.getByText('Обновлённое описание для опубликованного квеста.'),
    ).toBeVisible();
    await expect(page.getByText('Черновик', { exact: true })).toHaveCount(0);

    expect(createRequests).toHaveLength(1);
    expect(createRequests[0]?.variables?.['input']).toEqual({
      title: 'Космический черновик',
      description: 'Первое описание для админского сценария.',
    });

    expect(updateRequests).toHaveLength(1);
    expect(updateRequests[0]?.variables).toEqual({
      id: questState.id,
      input: {
        title: 'Космический маршрут',
        description: 'Обновлённое описание для опубликованного квеста.',
        isDraft: false,
      },
    });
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
