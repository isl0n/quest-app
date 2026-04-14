import { expect, test, type Page, type Route } from '@playwright/test';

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
  (body: GraphQlBody) => GraphQlHandlerResult | Promise<GraphQlHandlerResult>
>;

const adminSession = {
  id: 'pending-admin-1',
  email: 'pending-admin@quest.app',
  userName: 'pending-admin',
  role: 'ADMIN',
} as const;

const userSession = {
  id: 'pending-user-1',
  email: 'pending-user@quest.app',
  userName: 'pending-user',
  role: 'USER',
} as const;

test.describe('pending submit guards', () => {
  test('guest login sends only one Login mutation while the form is pending', async ({
    page,
  }) => {
    const loginRequests: GraphQlBody[] = [];
    const releaseLogin = createDeferred<void>();

    await mockGraphQl(page, {
      Login: async (body) => {
        loginRequests.push(body);
        await releaseLogin.promise;

        return {
          login: {
            __typename: 'AuthPayload',
            accessToken: 'pending-login-token',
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
    });

    await page.goto('/login?returnUrl=%2Fprofile', {
      waitUntil: 'domcontentloaded',
    });

    await page.getByLabel('Email').fill(userSession.email);
    await page
      .locator('input[autocomplete="current-password"]')
      .fill('user-password');

    const submitButton = page.locator('button[type="submit"]');

    await submitButton.dblclick();

    await expect
      .poll(() => loginRequests.length)
      .toBe(1);
    await expect(submitButton).toBeDisabled();
    await expect(submitButton).toContainText('Входим…');

    releaseLogin.resolve();

    await expect(page).toHaveURL(/\/profile$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' })
    ).toBeVisible();
    expect(loginRequests).toHaveLength(1);
    expect(loginRequests[0]?.variables?.['input']).toEqual({
      email: userSession.email,
      password: 'user-password',
    });
  });

  test('USER password change sends only one ChangeMyPassword mutation while the form is pending', async ({
    page,
  }) => {
    const changeRequests: GraphQlBody[] = [];
    const releaseChange = createDeferred<void>();

    await seedSession(page, userSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      ChangeMyPassword: async (body) => {
        changeRequests.push(body);
        await releaseChange.promise;

        return {
          changeMyPassword: true,
        };
      },
      MyQuestTotalResults: () => ({
        myQuestTotalResults: [],
      }),
    });

    await page.goto('/profile/password', { waitUntil: 'domcontentloaded' });

    await page
      .locator('input[autocomplete="current-password"]')
      .fill('old-secret');
    await page
      .locator('input[autocomplete="new-password"]')
      .first()
      .fill('new-secret');
    await page
      .locator('input[autocomplete="new-password"]')
      .nth(1)
      .fill('new-secret');

    const submitButton = page.locator('button[type="submit"]');

    await submitButton.dblclick();

    await expect
      .poll(() => changeRequests.length)
      .toBe(1);
    await expect(submitButton).toBeDisabled();
    await expect(submitButton).toContainText('Сохраняем…');

    releaseChange.resolve();

    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText('Пароль обновлён.')).toBeVisible();
    expect(changeRequests).toHaveLength(1);
    expect(changeRequests[0]?.variables?.['input']).toEqual({
      currentPassword: 'old-secret',
      newPassword: 'new-secret',
    });
  });

  test('ADMIN create-user form sends only one AdminCreateUser mutation while pending', async ({
    page,
  }) => {
    const createRequests: GraphQlBody[] = [];
    const releaseCreate = createDeferred<void>();
    const createdUserId = 'pending-user-created';

    await seedSession(page, adminSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      AdminCreateUser: async (body) => {
        createRequests.push(body);
        await releaseCreate.promise;

        return {
          adminCreateUser: {
            __typename: 'User',
            id: createdUserId,
            userName: 'Штурман',
            email: 'sturman@quest.app',
            role: 'USER',
          },
        };
      },
      User: () => ({
        user: {
          __typename: 'User',
          id: createdUserId,
          userName: 'Штурман',
          email: 'sturman@quest.app',
          role: 'USER',
          _count: {
            __typename: 'UserCount',
            results: 0,
            archivedResults: 0,
            authoredQuests: 0,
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
    });

    await page.goto('/users/add', { waitUntil: 'domcontentloaded' });

    await page.getByRole('textbox', { name: 'Имя пользователя' }).fill('  Штурман  ');
    await page.getByRole('textbox', { name: 'Email' }).fill('sturman@quest.app');
    await page.getByRole('textbox', { name: 'Пароль' }).fill('  orbital-secret  ');

    const submitButton = page.locator('.qa-user-add__actions button[type="submit"]');

    await submitButton.dblclick();

    await expect
      .poll(() => createRequests.length)
      .toBe(1);
    await expect(submitButton).toBeDisabled();
    await expect(submitButton).toContainText('Создаём…');

    releaseCreate.resolve();

    await expect(page).toHaveURL(new RegExp(`/users/${createdUserId}$`));
    await expect(
      page.getByRole('heading', { level: 1, name: 'Штурман' })
    ).toBeVisible();
    expect(createRequests).toHaveLength(1);
    expect(createRequests[0]?.variables?.['input']).toEqual({
      userName: 'Штурман',
      email: 'sturman@quest.app',
      password: 'orbital-secret',
      role: 'USER',
    });
  });

  test('ADMIN edit-user form sends only one AdminUpdateUser mutation while pending', async ({
    page,
  }) => {
    const updateRequests: GraphQlBody[] = [];
    const releaseUpdate = createDeferred<void>();
    const userId = 'pending-user-edit-1';
    let managedUser = {
      id: userId,
      userName: 'Навигатор',
      email: 'navigator@quest.app',
      role: 'USER' as const,
      _count: {
        results: 1,
        archivedResults: 0,
        authoredQuests: 0,
      },
    };

    await seedSession(page, adminSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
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
      QuestResultsPage: () => ({
        questResultsPage: {
          __typename: 'QuestResultPage',
          items: [],
          totalCount: 0,
        },
      }),
      AdminUpdateUser: async (body) => {
        updateRequests.push(body);
        await releaseUpdate.promise;

        managedUser = {
          ...managedUser,
          userName: 'Новый навигатор',
          email: 'new-navigator@quest.app',
          role: 'ADMIN',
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

    await page.goto(`/users/${userId}/edit`, {
      waitUntil: 'domcontentloaded',
    });

    await expect(
      page.getByRole('heading', { level: 1, name: 'Редактирование пользователя' })
    ).toBeVisible();

    await page.getByRole('textbox', { name: 'Имя пользователя' }).fill('  Новый навигатор  ');
    await page.getByRole('textbox', { name: 'Email' }).fill('new-navigator@quest.app');
    await page.getByRole('combobox', { name: 'Роль' }).selectOption({
      label: 'Администратор',
    });

    const submitButton = page.locator('.qa-user-edit__actions button[type="submit"]');

    await submitButton.dblclick();

    await expect
      .poll(() => updateRequests.length)
      .toBe(1);
    await expect(submitButton).toBeDisabled();
    await expect(submitButton).toContainText('Сохраняем…');

    releaseUpdate.resolve();

    await expect(page).toHaveURL(new RegExp(`/users/${userId}$`));
    await expect(
      page.getByRole('heading', { level: 1, name: 'Новый навигатор' })
    ).toBeVisible();
    expect(updateRequests).toHaveLength(1);
    expect(updateRequests[0]?.variables?.['input']).toEqual({
      id: userId,
      userName: 'Новый навигатор',
      email: 'new-navigator@quest.app',
      role: 'ADMIN',
    });
  });

  test('ADMIN create-quest form sends only one QuestCreate mutation while pending', async ({
    page,
  }) => {
    const createRequests: GraphQlBody[] = [];
    const releaseCreate = createDeferred<void>();
    const questId = 'pending-quest-created';
    const createdQuest = {
      id: questId,
      title: 'Орбитальный квест',
      description: 'Квест для проверки pending-guard.',
      createdAt: '2026-04-09T12:00:00.000Z',
      isDraft: true,
      questionsCount: 0,
    };

    await seedSession(page, adminSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      QuestCreate: async (body) => {
        createRequests.push(body);
        await releaseCreate.promise;

        return {
          questCreate: {
            __typename: 'Quest',
            id: createdQuest.id,
            title: createdQuest.title,
            description: createdQuest.description,
            createdAt: createdQuest.createdAt,
            isDraft: createdQuest.isDraft,
            author: {
              __typename: 'User',
              id: adminSession.id,
              userName: adminSession.userName,
              email: adminSession.email,
            },
            _count: {
              __typename: 'QuestCountOutputType',
              questions: createdQuest.questionsCount,
            },
          },
        };
      },
      Quest: () => ({
        quest: {
          __typename: 'Quest',
          id: createdQuest.id,
          title: createdQuest.title,
          description: createdQuest.description,
          createdAt: createdQuest.createdAt,
          isDraft: createdQuest.isDraft,
          author: {
            __typename: 'User',
            id: adminSession.id,
            userName: adminSession.userName,
            email: adminSession.email,
          },
          _count: {
            __typename: 'QuestCountOutputType',
            questions: createdQuest.questionsCount,
          },
        },
      }),
      Questions: () => ({
        questions: [],
      }),
      Answers: () => ({
        answers: [],
      }),
      QuestPassStatus: () => ({
        questPassStatus: {
          __typename: 'QuestPassStatusDto',
          questId,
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

    await page.goto('/quests/add', { waitUntil: 'domcontentloaded' });

    await page.getByRole('textbox', { name: 'Название' }).fill('  Орбитальный квест  ');
    await page
      .getByRole('textbox', { name: 'Описание' })
      .fill('  Квест для проверки pending-guard.  ');

    const submitButton = page.locator('.qa-quest-add__actions button[type="submit"]');

    await submitButton.dblclick();

    await expect
      .poll(() => createRequests.length)
      .toBe(1);
    await expect(submitButton).toBeDisabled();
    await expect(submitButton).toContainText('Создаём…');

    releaseCreate.resolve();

    await expect(page).toHaveURL(new RegExp(`/quests/${questId}$`));
    await expect(
      page.getByRole('heading', { level: 2, name: 'Орбитальный квест' })
    ).toBeVisible();
    expect(createRequests).toHaveLength(1);
    expect(createRequests[0]?.variables?.['input']).toEqual({
      title: 'Орбитальный квест',
      description: 'Квест для проверки pending-guard.',
    });
  });

  test('ADMIN edit-quest form sends only one QuestUpdate mutation while pending', async ({
    page,
  }) => {
    const updateRequests: GraphQlBody[] = [];
    const releaseUpdate = createDeferred<void>();
    const questId = 'pending-quest-edit-1';
    let editableQuest = {
      id: questId,
      title: 'Старый орбитальный квест',
      description: 'Старое описание.',
      createdAt: '2026-04-09T13:00:00.000Z',
      isDraft: true,
      questionsCount: 1,
    };

    await seedSession(page, adminSession);
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      Quest: () => ({
        quest: {
          __typename: 'Quest',
          id: editableQuest.id,
          title: editableQuest.title,
          description: editableQuest.description,
          createdAt: editableQuest.createdAt,
          isDraft: editableQuest.isDraft,
          author: {
            __typename: 'User',
            id: adminSession.id,
            userName: adminSession.userName,
            email: adminSession.email,
          },
          _count: {
            __typename: 'QuestCountOutputType',
            questions: editableQuest.questionsCount,
          },
        },
      }),
      Questions: () => ({
        questions: [],
      }),
      Answers: () => ({
        answers: [],
      }),
      QuestUpdate: async (body) => {
        updateRequests.push(body);
        await releaseUpdate.promise;

        editableQuest = {
          ...editableQuest,
          title: 'Новый орбитальный квест',
          description: 'Новое описание.',
          isDraft: false,
        };

        return {
          questUpdate: {
            __typename: 'Quest',
            id: editableQuest.id,
            title: editableQuest.title,
            description: editableQuest.description,
            createdAt: editableQuest.createdAt,
            isDraft: editableQuest.isDraft,
            author: {
              __typename: 'User',
              id: adminSession.id,
              userName: adminSession.userName,
              email: adminSession.email,
            },
            _count: {
              __typename: 'QuestCountOutputType',
              questions: editableQuest.questionsCount,
            },
          },
        };
      },
      QuestPassStatus: () => ({
        questPassStatus: {
          __typename: 'QuestPassStatusDto',
          questId,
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

    await page.goto(`/quests/${questId}/edit`, {
      waitUntil: 'domcontentloaded',
    });

    await expect(
      page.getByRole('heading', { level: 1, name: 'Редактирование квеста' })
    ).toBeVisible();

    await page.getByRole('textbox', { name: 'Название' }).fill('  Новый орбитальный квест  ');
    await page.getByRole('textbox', { name: 'Описание' }).fill('  Новое описание.  ');
    await page.getByRole('switch', { name: 'Черновик' }).click();

    const submitButton = page.locator('.qa-quest-edit__actions button[type="submit"]');

    await submitButton.dblclick();

    await expect
      .poll(() => updateRequests.length)
      .toBe(1);
    await expect(submitButton).toBeDisabled();
    await expect(submitButton).toContainText('Сохраняем…');

    releaseUpdate.resolve();

    await expect(page).toHaveURL(new RegExp(`/quests/${questId}$`));
    await expect(
      page.getByRole('heading', { level: 2, name: 'Новый орбитальный квест' })
    ).toBeVisible();
    expect(updateRequests).toHaveLength(1);
    expect(updateRequests[0]?.variables?.['id']).toBe(questId);
    expect(updateRequests[0]?.variables?.['input']).toEqual({
      title: 'Новый орбитальный квест',
      description: 'Новое описание.',
      isDraft: false,
    });
  });
});

function createDeferred<T>(): {
  promise: Promise<T>;
  resolve: (value: T | PromiseLike<T>) => void;
  reject: (reason?: unknown) => void;
} {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;

  const promise = new Promise<T>((innerResolve, innerReject) => {
    resolve = innerResolve;
    reject = innerReject;
  });

  return {
    promise,
    resolve,
    reject,
  };
}

async function seedSession(
  page: Page,
  session: typeof adminSession | typeof userSession
): Promise<void> {
  await page.addInitScript((payload) => {
    localStorage.setItem('qa.token', `e2e-${payload.id}-token`);
    localStorage.setItem('qa.me', JSON.stringify(payload));
  }, session);
}

async function mockGraphQl(page: Page, handlers: GraphQlHandlers): Promise<void> {
  await page.route('**/api/graphql', async (route) => {
    const body = route.request().postDataJSON() as GraphQlBody;
    const operationName = body.operationName ?? 'unknown';
    const handler = handlers[operationName];

    if (!handler) {
      await fulfillUnhandled(route, operationName);
      return;
    }

    const result = await handler(body);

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
      body: JSON.stringify({
        data: result,
      }),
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
