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
  id: 'admin-conflict-recovery-1',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

test.describe('admin conflict recovery flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
  });

  test('ADMIN recovers from create-user and edit-user conflicts and finishes on the updated user card', async ({
    page,
  }) => {
    const createRequests: GraphQlBody[] = [];
    const updateRequests: GraphQlBody[] = [];
    let createAttempts = 0;
    let updateAttempts = 0;

    let managedUser = {
      id: 'user-recovery-1',
      userName: 'Свежий пользователь',
      email: 'fresh-user@quest.app',
      role: 'USER' as const,
      _count: {
        results: 0,
        archivedResults: 0,
        authoredQuests: 0,
      },
    };

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      AdminCreateUser: (body) => {
        createRequests.push(body);
        createAttempts += 1;

        if (createAttempts === 1) {
          return {
            __errors: [
              {
                message: 'Email already exists',
                extensions: {
                  code: 'P2002',
                },
              },
            ],
          };
        }

        const input = body.variables?.['input'] as
          | {
              userName?: string;
              email?: string;
              role?: 'ADMIN' | 'USER';
            }
          | undefined;

        managedUser = {
          ...managedUser,
          userName: input?.userName ?? managedUser.userName,
          email: input?.email ?? managedUser.email,
          role: (input?.role ?? managedUser.role) as 'USER',
        };

        return {
          adminCreateUser: {
            __typename: 'User',
            id: managedUser.id,
            userName: managedUser.userName,
            email: managedUser.email,
            role: managedUser.role,
          },
        };
      },
      User: () => ({
        user: {
          __typename: 'User',
          id: managedUser.id,
          userName: managedUser.userName,
          email: managedUser.email,
          role: managedUser.role,
          _count: {
            __typename: 'UserCount',
            results: managedUser._count.results,
            archivedResults: managedUser._count.archivedResults,
            authoredQuests: managedUser._count.authoredQuests,
          },
        },
      }),
      UserActiveResultsPage: () => ({
        questResultsPage: {
          __typename: 'QuestResultPage',
          items: [],
          totalCount: 0,
        },
      }),
      AdminUpdateUser: (body) => {
        updateRequests.push(body);
        updateAttempts += 1;

        if (updateAttempts === 1) {
          return {
            __errors: [
              {
                message: 'UserName already exists',
                extensions: {
                  code: 'P2002',
                },
              },
            ],
          };
        }

        const input = body.variables?.['input'] as
          | {
              id?: string;
              userName?: string;
              email?: string;
              role?: 'ADMIN' | 'USER';
            }
          | undefined;

        managedUser = {
          ...managedUser,
          userName: input?.userName ?? managedUser.userName,
          email: input?.email ?? managedUser.email,
          role: (input?.role ?? managedUser.role) as 'USER',
        };

        return {
          adminUpdateUser: {
            __typename: 'User',
            id: managedUser.id,
            userName: managedUser.userName,
            email: managedUser.email,
            role: managedUser.role,
          },
        };
      },
    });

    await page.goto('/users/add', { waitUntil: 'domcontentloaded' });

    await page.getByRole('textbox', { name: 'Имя пользователя' }).fill('Свежий пользователь');
    await page.getByRole('textbox', { name: 'Email' }).fill('taken@quest.app');
    await page.getByRole('textbox', { name: 'Пароль' }).fill('orbital-pass');
    await page.getByRole('button', { name: 'Создать пользователя' }).click();

    await expect(
      page.getByText('Пользователь с таким email уже существует.')
    ).toBeVisible();
    await expect(page).toHaveURL(/\/users\/add$/);

    await page.getByRole('textbox', { name: 'Email' }).fill('fresh-user@quest.app');
    await page.getByRole('button', { name: 'Создать пользователя' }).click();

    await expect(page).toHaveURL(new RegExp(`/users/${managedUser.id}$`));
    await expect(
      page.getByRole('heading', { level: 1, name: managedUser.userName })
    ).toBeVisible();
    await expect(page.getByText(managedUser.email)).toBeVisible();

    await page.getByRole('link', { name: 'Редактировать' }).click();

    await expect(page).toHaveURL(new RegExp(`/users/${managedUser.id}/edit$`));
    await page.getByRole('textbox', { name: 'Имя пользователя' }).fill('Занятое имя');
    await page.getByRole('button', { name: 'Сохранить изменения' }).click();

    await expect(
      page.getByText('Пользователь с таким именем уже существует.')
    ).toBeVisible();

    await page.getByRole('textbox', { name: 'Имя пользователя' }).fill('Успешно обновлённый');
    await page.getByRole('textbox', { name: 'Email' }).fill('updated-user@quest.app');
    await page.getByRole('button', { name: 'Сохранить изменения' }).click();

    await expect(page).toHaveURL(new RegExp(`/users/${managedUser.id}$`));
    await expect(
      page.getByRole('heading', { level: 1, name: 'Успешно обновлённый' })
    ).toBeVisible();
    await expect(page.getByText('updated-user@quest.app')).toBeVisible();

    expect(createRequests).toHaveLength(2);
    expect(createRequests[0]?.variables?.['input']).toEqual({
      userName: 'Свежий пользователь',
      email: 'taken@quest.app',
      password: 'orbital-pass',
      role: 'USER',
    });
    expect(createRequests[1]?.variables?.['input']).toEqual({
      userName: 'Свежий пользователь',
      email: 'fresh-user@quest.app',
      password: 'orbital-pass',
      role: 'USER',
    });

    expect(updateRequests).toHaveLength(2);
    expect(updateRequests[0]?.variables?.['input']).toEqual({
      id: managedUser.id,
      userName: 'Занятое имя',
      email: 'fresh-user@quest.app',
      role: 'USER',
    });
    expect(updateRequests[1]?.variables?.['input']).toEqual({
      id: managedUser.id,
      userName: 'Успешно обновлённый',
      email: 'updated-user@quest.app',
      role: 'USER',
    });
  });

  test('ADMIN recovers from create-quest and edit-quest conflicts and finishes on the published quest card', async ({
    page,
  }) => {
    const createRequests: GraphQlBody[] = [];
    const updateRequests: GraphQlBody[] = [];
    let createAttempts = 0;
    let updateAttempts = 0;

    let questState = {
      id: 'quest-recovery-1',
      title: 'Свежий маршрут',
      description: 'Описание после успешного создания.',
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
        createAttempts += 1;

        if (createAttempts === 1) {
          return {
            __errors: [
              {
                message: 'Quest title already exists',
                extensions: {
                  code: 'CONFLICT',
                },
              },
            ],
          };
        }

        const input = body.variables?.['input'] as
          | {
              title?: string;
              description?: string;
            }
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
        questions: [
          {
            __typename: 'Question',
            id: 'question-recovery-1',
            questId: questState.id,
            order: 1,
            text: 'Какой маршрут остаётся опубликованным?',
          },
        ],
      }),
      Answers: () => ({
        answers: [
          {
            __typename: 'Answer',
            id: 'answer-recovery-1',
            questionId: 'question-recovery-1',
            text: 'Этот',
            isCorrect: true,
          },
          {
            __typename: 'Answer',
            id: 'answer-recovery-2',
            questionId: 'question-recovery-1',
            text: 'Не этот',
            isCorrect: false,
          },
        ],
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
      QuestUpdate: (body) => {
        updateRequests.push(body);
        updateAttempts += 1;

        if (updateAttempts === 1) {
          return {
            __errors: [
              {
                message: 'Quest title already exists',
                extensions: {
                  code: 'CONFLICT',
                },
              },
            ],
          };
        }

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
    });

    await page.goto('/quests/add', { waitUntil: 'domcontentloaded' });

    await page.getByRole('textbox', { name: 'Название' }).fill('Повторяющийся маршрут');
    await page.getByRole('textbox', { name: 'Описание' }).fill('Описание после успешного создания.');
    await page.getByRole('button', { name: 'Создать квест' }).click();

    await expect(
      page.getByText('Квест с таким названием уже существует.')
    ).toBeVisible();
    await expect(page).toHaveURL(/\/quests\/add$/);

    await page.getByRole('textbox', { name: 'Название' }).fill('Свежий маршрут');
    await page.getByRole('button', { name: 'Создать квест' }).click();

    await expect(page).toHaveURL(new RegExp(`/quests/${questState.id}$`));
    await expect(
      page.getByRole('heading', { level: 1, name: questState.title })
    ).toBeVisible();
    await expect(page.getByText('Черновик', { exact: true })).toBeVisible();

    await page.getByRole('link', { name: 'Редактировать квест' }).click();

    await expect(page).toHaveURL(new RegExp(`/quests/${questState.id}/edit$`));
    await page.getByRole('textbox', { name: 'Название' }).fill('Занятый маршрут');
    await page.getByRole('button', { name: 'Сохранить изменения' }).click();

    await expect(
      page.getByText('Квест с таким названием уже существует.')
    ).toBeVisible();

    await page.getByRole('textbox', { name: 'Название' }).fill('Финальный маршрут');
    await page
      .getByRole('textbox', { name: 'Описание' })
      .fill('Опубликованное описание после исправления конфликта.');
    await page.getByRole('switch', { name: 'Черновик' }).click();
    await page.getByRole('button', { name: 'Сохранить изменения' }).click();

    await expect(page).toHaveURL(new RegExp(`/quests/${questState.id}$`));
    await expect(
      page.getByRole('heading', { level: 1, name: 'Финальный маршрут' })
    ).toBeVisible();
    await expect(
      page.getByText('Опубликованное описание после исправления конфликта.')
    ).toBeVisible();
    await expect(page.getByText('Черновик', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Начать' })).toBeVisible();

    expect(createRequests).toHaveLength(2);
    expect(createRequests[0]?.variables?.['input']).toEqual({
      title: 'Повторяющийся маршрут',
      description: 'Описание после успешного создания.',
    });
    expect(createRequests[1]?.variables?.['input']).toEqual({
      title: 'Свежий маршрут',
      description: 'Описание после успешного создания.',
    });

    expect(updateRequests).toHaveLength(2);
    expect(updateRequests[0]?.variables).toEqual({
      id: questState.id,
      input: {
        title: 'Занятый маршрут',
        description: 'Описание после успешного создания.',
        isDraft: true,
      },
    });
    expect(updateRequests[1]?.variables).toEqual({
      id: questState.id,
      input: {
        title: 'Финальный маршрут',
        description: 'Опубликованное описание после исправления конфликта.',
        isDraft: false,
      },
    });
  });
});

async function seedAdminSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-admin-conflict-recovery-token');
    localStorage.setItem('qa.me', JSON.stringify(session));
  }, adminSession);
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
