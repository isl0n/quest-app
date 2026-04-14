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
  id: 'admin-mutation-recovery-1',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

const userSession = {
  id: 'user-mutation-recovery-1',
  email: 'user@quest.app',
  userName: 'user',
  role: 'USER',
} as const;

test.describe('mutation recovery flow', () => {
  test('ADMIN retries quest deletion after an initial failure and then returns to the catalogue', async ({
    page,
  }) => {
    const deleteRequests: GraphQlBody[] = [];
    let deleteAttempts = 0;
    let questDeleted = false;

    await seedSession(page, adminSession, 'e2e-mutation-recovery-admin-delete');
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      Quest: () => ({
        quest: questDeleted
          ? null
          : {
              __typename: 'Quest',
              id: 'quest-mutation-recovery-delete',
              title: 'Удаляемый квест',
              description: 'Карточка для повторной попытки удаления.',
              createdAt: '2026-04-07T09:00:00.000Z',
              isDraft: true,
              author: {
                __typename: 'User',
                id: adminSession.id,
                userName: adminSession.userName,
                email: adminSession.email,
              },
              _count: {
                __typename: 'QuestCountOutputType',
                questions: 2,
              },
            },
      }),
      QuestPassStatus: () => ({
        questPassStatus: {
          __typename: 'QuestPassStatusDto',
          questId: 'quest-mutation-recovery-delete',
          canStart: true,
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
      Quests: () => ({
        questsPage: {
          __typename: 'QuestPage',
          items: questDeleted
            ? []
            : [
                {
                  __typename: 'Quest',
                  id: 'quest-mutation-recovery-delete',
                  title: 'Удаляемый квест',
                  description: 'Карточка для повторной попытки удаления.',
                  createdAt: '2026-04-07T09:00:00.000Z',
                  isDraft: true,
                  author: {
                    __typename: 'User',
                    id: adminSession.id,
                    userName: adminSession.userName,
                  },
                  _count: {
                    __typename: 'QuestCountOutputType',
                    questions: 2,
                  },
                },
              ],
          totalCount: questDeleted ? 0 : 1,
        },
      }),
      QuestDelete: (body) => {
        deleteRequests.push(body);
        deleteAttempts += 1;

        if (deleteAttempts === 1) {
          return {
            __errors: [
              {
                message: 'Удаление временно недоступно.',
              },
            ],
          };
        }

        questDeleted = true;

        return {
          questDelete: {
            __typename: 'Quest',
            id: 'quest-mutation-recovery-delete',
            title: 'Удаляемый квест',
            description: 'Карточка для повторной попытки удаления.',
            createdAt: '2026-04-07T09:00:00.000Z',
            isDraft: true,
          },
        };
      },
    });

    await page.goto('/quests/quest-mutation-recovery-delete');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Удаляемый квест' }),
    ).toBeVisible();

    await confirmQuestDelete(page);

    await expect(page).toHaveURL(/\/quests\/quest-mutation-recovery-delete$/);
    await expect(page.getByText('Удаление временно недоступно.')).toBeVisible();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Удаляемый квест' }),
    ).toBeVisible();

    await confirmQuestDelete(page);

    await expect(page).toHaveURL(/\/quests$/);
    await expect(page.getByText('Квесты не найдены')).toBeVisible();

    expect(deleteRequests).toHaveLength(2);
    expect(deleteRequests[0]?.variables).toEqual({
      id: 'quest-mutation-recovery-delete',
    });
    expect(deleteRequests[1]?.variables).toEqual({
      id: 'quest-mutation-recovery-delete',
    });
  });

  test('ADMIN retries result archiving after an initial failure and eventually clears the active results block', async ({
    page,
  }) => {
    const archiveRequests: GraphQlBody[] = [];
    let archiveAttempts = 0;
    let archived = false;

    await seedSession(page, adminSession, 'e2e-mutation-recovery-admin-archive');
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
          id: 'quest-mutation-recovery-archive',
          title: 'Архивируемый квест',
          description: 'Карточка для повторной архивации результата.',
          createdAt: '2026-04-07T09:10:00.000Z',
          isDraft: false,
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
      QuestPassStatus: () => ({
        questPassStatus: {
          __typename: 'QuestPassStatusDto',
          questId: 'quest-mutation-recovery-archive',
          canStart: true,
          status: 'AVAILABLE',
          persistedOnComplete: true,
          existingResultId: null,
        },
      }),
      QuestCardResultsPage: () => ({
        questResultsPage: {
          __typename: 'QuestResultPage',
          items: archived
            ? []
            : [
                {
                  __typename: 'QuestResult',
                  id: 'result-mutation-recovery-1',
                  completedAt: '2026-04-07T09:12:00.000Z',
                  score: 7,
                  user: {
                    __typename: 'User',
                    id: 'user-archive-retry',
                    userName: 'retry-player',
                    email: 'retry-player@quest.app',
                  },
                },
              ],
          totalCount: archived ? 0 : 1,
        },
      }),
      QuestResultArchiveCreate: (body) => {
        archiveRequests.push(body);
        archiveAttempts += 1;

        if (archiveAttempts === 1) {
          return {
            __errors: [
              {
                message: 'Архив временно недоступен.',
              },
            ],
          };
        }

        archived = true;

        return {
          questResultArchiveCreate: {
            __typename: 'QuestResultArchive',
            id: 'archive-mutation-recovery-1',
            archivedAt: '2026-04-07T09:13:00.000Z',
            reason: 'дубль',
          },
        };
      },
    });

    await page.goto('/quests/quest-mutation-recovery-archive');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Архивируемый квест' }),
    ).toBeVisible();
    await expect(page.locator('.qa-result-card')).toHaveCount(1);

    await archiveFirstResult(page, '  дубль  ');

    await expect(page.getByText('Архив временно недоступен.')).toBeVisible();
    await expect(page.locator('.qa-result-card')).toHaveCount(1);

    await archiveFirstResult(page, '  дубль  ');

    await expect(
      page.getByText('По этому квесту пока нет завершённых прохождений.'),
    ).toBeVisible();

    expect(archiveRequests).toHaveLength(2);
    expect(archiveRequests[0]?.variables).toEqual({
      input: {
        questResultId: 'result-mutation-recovery-1',
        reason: 'дубль',
      },
    });
    expect(archiveRequests[1]?.variables).toEqual({
      input: {
        questResultId: 'result-mutation-recovery-1',
        reason: 'дубль',
      },
    });
  });

  test('USER retries password change after a generic failure and then returns to profile on success', async ({
    page,
  }) => {
    const changePasswordRequests: GraphQlBody[] = [];
    let changeAttempts = 0;

    await seedSession(page, userSession, 'e2e-mutation-recovery-user-password');
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      ChangeMyPassword: (body) => {
        changePasswordRequests.push(body);
        changeAttempts += 1;

        if (changeAttempts === 1) {
          return {
            __errors: [
              {
                message: 'Unexpected mutation failure',
              },
            ],
          };
        }

        return {
          changeMyPassword: true,
        };
      },
      MyQuestTotalResults: () => ({
        myQuestTotalResults: [],
      }),
    });

    await page.goto('/profile/password');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Смена пароля' }),
    ).toBeVisible();

    await fillChangePasswordForm(page);
    await page.getByRole('button', { name: 'Обновить пароль' }).click();

    await expect(page).toHaveURL(/\/profile\/password$/);
    await expect(
      page.getByText('Не удалось обновить пароль. Попробуйте ещё раз.'),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Обновить пароль' }).click();

    await expect(page).toHaveURL(/\/profile$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' }),
    ).toBeVisible();
    await expect(page.getByText('Пароль обновлён.')).toBeVisible();

    expect(changePasswordRequests).toHaveLength(2);
    expect(changePasswordRequests[0]?.variables?.['input']).toEqual({
      currentPassword: 'old-secret',
      newPassword: 'new-secret',
    });
    expect(changePasswordRequests[1]?.variables?.['input']).toEqual({
      currentPassword: 'old-secret',
      newPassword: 'new-secret',
    });
  });
});

async function confirmQuestDelete(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Удалить квест' }).click();
  await expect(
    page.getByRole('heading', { level: 2, name: 'Удалить квест?' }),
  ).toBeVisible();
  await page
    .locator('.qa-quest-delete-dialog__actions')
    .getByRole('button', { name: 'Удалить квест' })
    .click();
}

async function archiveFirstResult(page: Page, reason: string): Promise<void> {
  const resultCard = page.locator('.qa-result-card').first();
  await resultCard
    .getByRole('button', { name: 'Архивировать результат' })
    .click();
  await expect(
    page.getByRole('heading', {
      level: 2,
      name: 'Перенести результат в архив?',
    }),
  ).toBeVisible();
  await page.getByLabel('Комментарий').fill(reason);
  await page.getByRole('button', { name: 'Перенести в архив' }).click();
}

async function fillChangePasswordForm(page: Page): Promise<void> {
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
}

async function seedSession(
  page: Page,
  session: typeof adminSession | typeof userSession,
  token: string,
): Promise<void> {
  await page.addInitScript(
    ({ nextSession, nextToken }) => {
      localStorage.setItem('qa.token', nextToken);
      localStorage.setItem('qa.me', JSON.stringify(nextSession));
    },
    {
      nextSession: session,
      nextToken: token,
    },
  );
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
