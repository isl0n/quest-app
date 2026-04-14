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
  id: 'retry-user-1',
  email: 'retry-user@quest.app',
  userName: 'retry-player',
  role: 'USER',
} as const;

const adminSession = {
  id: 'retry-admin-1',
  email: 'retry-admin@quest.app',
  userName: 'retry-admin',
  role: 'ADMIN',
} as const;

test.describe('retryable error states flow', () => {
  test('USER retries quests list after an initial GraphQL failure', async ({
    page,
  }) => {
    let questsFailuresLeft = 1;
    let questsCalls = 0;

    await seedSession(page, userSession, 'e2e-retry-user-quests-token');
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      Quests: () => {
        questsCalls += 1;

        if (questsFailuresLeft > 0) {
          questsFailuresLeft -= 1;
          return {
            __errors: [
              {
                message: 'Каталог квестов временно недоступен.',
              },
            ],
          };
        }

        return {
          questsPage: {
            __typename: 'QuestPage',
            items: [
              {
                __typename: 'Quest',
                id: 'retry-quest-1',
                title: 'Маршрут восстановления',
                description: 'Квест появился после повторной попытки.',
                createdAt: '2026-04-06T19:00:00.000Z',
                isDraft: false,
                author: {
                  __typename: 'User',
                  id: 'author-retry-1',
                  userName: 'Ирина',
                },
                _count: {
                  __typename: 'QuestCountOutputType',
                  questions: 3,
                },
              },
            ],
            totalCount: 1,
          },
        };
      },
    });

    await page.goto('/quests');

    await expect(
      page.getByText('Не удалось загрузить список квестов')
    ).toBeVisible();
    await expect(
      page.getByText('Каталог квестов временно недоступен.')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Повторить' }).click();

    await expect(
      page.getByRole('heading', { level: 1, name: 'Квесты' })
    ).toBeVisible();
    await expect(page.locator('.qa-quests-list__card')).toHaveCount(1);
    await expect(page.getByText('Маршрут восстановления')).toBeVisible();
    expect(questsCalls).toBe(2);
  });

  test('USER retries profile results after an initial GraphQL failure', async ({
    page,
  }) => {
    let profileFailuresLeft = 1;
    let profileCalls = 0;

    await seedSession(page, userSession, 'e2e-retry-user-profile-token');
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      MyQuestTotalResults: () => {
        profileCalls += 1;

        if (profileFailuresLeft > 0) {
          profileFailuresLeft -= 1;
          return {
            __errors: [
              {
                message: 'Результаты профиля временно недоступны.',
              },
            ],
          };
        }

        return {
          myQuestTotalResults: [
            {
              __typename: 'QuestResult',
              id: 'retry-profile-result-1',
              completedAt: '2026-04-05T12:00:00.000Z',
              score: 9,
              questId: 'retry-profile-quest-1',
              quest: {
                __typename: 'Quest',
                title: 'Квест после повтора',
              },
            },
          ],
        };
      },
    });

    await page.goto('/profile');

    await expect(
      page.getByText('Не удалось загрузить результаты')
    ).toBeVisible();
    await expect(
      page.getByText('Результаты профиля временно недоступны.')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Повторить' }).click();

    await expect(
      page.locator('.qa-result-card').filter({ hasText: 'Квест после повтора' })
    ).toBeVisible();
    await expect(page.getByText('Показано: 1')).toBeVisible();
    expect(profileCalls).toBe(2);
  });

  test('ADMIN retries archive list after an initial GraphQL failure', async ({
    page,
  }) => {
    let archiveFailuresLeft = 1;
    let archiveCalls = 0;

    await seedSession(page, adminSession, 'e2e-retry-admin-archive-token');
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      QuestResultArchives: () => {
        archiveCalls += 1;

        if (archiveFailuresLeft > 0) {
          archiveFailuresLeft -= 1;
          return {
            __errors: [
              {
                message: 'Архив результатов временно недоступен.',
              },
            ],
          };
        }

        return {
          questResultArchivesPage: {
            __typename: 'QuestResultArchivePage',
            items: [
              {
                __typename: 'QuestResultArchive',
                id: 'retry-archive-1',
                score: 7,
                completedAt: '2026-04-04T10:00:00.000Z',
                archivedAt: '2026-04-06T12:00:00.000Z',
                reason: 'повторная проверка',
                user: {
                  __typename: 'User',
                  id: 'archive-user-1',
                  userName: 'Роман',
                },
                quest: {
                  __typename: 'Quest',
                  id: 'archive-quest-1',
                  title: 'Архивный квест',
                },
                archivedBy: {
                  __typename: 'User',
                  userName: 'retry-admin',
                },
              },
            ],
            totalCount: 1,
          },
        };
      },
    });

    await page.goto('/archive');

    await expect(
      page.getByText('Не удалось загрузить архив результатов')
    ).toBeVisible();
    await expect(
      page.getByText('Архив результатов временно недоступен.')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Повторить' }).click();

    await expect(
      page.getByRole('heading', { level: 1, name: 'Архив результатов' })
    ).toBeVisible();
    await expect(page.locator('.qa-archive__item-card')).toHaveCount(1);
    await expect(page.getByText('Архивный квест')).toBeVisible();
    expect(archiveCalls).toBe(2);
  });
});

async function seedSession(
  page: Page,
  session: typeof userSession | typeof adminSession,
  token: string
): Promise<void> {
  await page.addInitScript(
    (payload) => {
      localStorage.setItem('qa.token', payload.token);
      localStorage.setItem('qa.me', JSON.stringify(payload.session));
    },
    {
      token,
      session,
    }
  );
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
