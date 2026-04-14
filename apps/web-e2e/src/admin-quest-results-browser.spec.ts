import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => Record<string, unknown>
>;

type QuestResultItem = {
  id: string;
  completedAt: string;
  score: number;
  user: {
    id: string;
    userName: string;
    email: string;
  };
};

const adminSession = {
  id: 'admin-quest-results-browser',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

const quest = {
  id: 'quest-results-901',
  title: 'Навигация по результатам',
  description: 'Квест для браузерного сценария с пагинацией результатов.',
  createdAt: '2026-04-06T10:00:00.000Z',
  isDraft: false,
  author: {
    id: 'author-results-1',
    userName: 'Ирина',
    email: 'irina@quest.app',
  },
  _count: {
    questions: 5,
  },
} as const;

const resultsSeed: QuestResultItem[] = [
  {
    id: 'result-907',
    completedAt: '2026-04-06T12:07:00.000Z',
    score: 9,
    user: {
      id: 'user-907',
      userName: 'Алексей',
      email: 'alexey@quest.app',
    },
  },
  {
    id: 'result-906',
    completedAt: '2026-04-06T12:06:00.000Z',
    score: 4,
    user: {
      id: 'user-906',
      userName: 'Борис',
      email: 'boris@quest.app',
    },
  },
  {
    id: 'result-905',
    completedAt: '2026-04-06T12:05:00.000Z',
    score: 8,
    user: {
      id: 'user-905',
      userName: 'Вера',
      email: 'vera@quest.app',
    },
  },
  {
    id: 'result-904',
    completedAt: '2026-04-06T12:04:00.000Z',
    score: 6,
    user: {
      id: 'user-904',
      userName: 'Глеб',
      email: 'gleb@quest.app',
    },
  },
  {
    id: 'result-903',
    completedAt: '2026-04-06T12:03:00.000Z',
    score: 10,
    user: {
      id: 'user-903',
      userName: 'Дина',
      email: 'dina@quest.app',
    },
  },
  {
    id: 'result-902',
    completedAt: '2026-04-06T12:02:00.000Z',
    score: 5,
    user: {
      id: 'user-902',
      userName: 'Егор',
      email: 'egor@quest.app',
    },
  },
  {
    id: 'result-901',
    completedAt: '2026-04-06T12:01:00.000Z',
    score: 7,
    user: {
      id: 'user-901',
      userName: 'Жанна',
      email: 'zhanna@quest.app',
    },
  },
];

test.describe('admin quest results browser flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
  });

  test('ADMIN paginates, sorts, browses result users, and resets quest-card result controls', async ({
    page,
  }) => {
    const resultsRequests: GraphQlBody[] = [];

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
          id: quest.id,
          title: quest.title,
          description: quest.description,
          createdAt: quest.createdAt,
          isDraft: quest.isDraft,
          author: {
            __typename: 'User',
            id: quest.author.id,
            userName: quest.author.userName,
            email: quest.author.email,
          },
          _count: {
            __typename: 'QuestCountOutputType',
            questions: quest._count.questions,
          },
        },
      }),
      QuestPassStatus: (body) => ({
        questPassStatus: {
          __typename: 'QuestPassStatusDto',
          questId: (body.variables?.['id'] as string | undefined) ?? quest.id,
          canStart: true,
          status: 'AVAILABLE',
          persistedOnComplete: true,
          existingResultId: null,
        },
      }),
      QuestCardResultsPage: (body) => {
        resultsRequests.push(body);

        const args = body.variables?.['args'] as
          | {
              skip?: number;
              take?: number;
              orderBy?: Array<{
                field?: 'CompletedAt' | 'Score';
                direction?: 'asc' | 'desc';
              }>;
              filter?: {
                questId?: string;
              };
            }
          | undefined;
        const skip = typeof args?.skip === 'number' ? args.skip : 0;
        const take = typeof args?.take === 'number' ? args.take : 5;
        const orderField = args?.orderBy?.[0]?.field ?? 'CompletedAt';
        const orderDirection = args?.orderBy?.[0]?.direction ?? 'desc';
        const direction = orderDirection === 'asc' ? 1 : -1;

        const filtered = resultsSeed.filter(
          () => (args?.filter?.questId ?? quest.id) === quest.id
        );
        const sorted = [...filtered].sort((left, right) => {
          if (orderField === 'Score') {
            return (left.score - right.score) * direction;
          }

          return (
            (new Date(left.completedAt).getTime() -
              new Date(right.completedAt).getTime()) * direction
          );
        });

        return {
          questResultsPage: {
            __typename: 'QuestResultPage',
            items: sorted.slice(skip, skip + take).map((result) => ({
              __typename: 'QuestResult',
              id: result.id,
              completedAt: result.completedAt,
              score: result.score,
              user: {
                __typename: 'User',
                id: result.user.id,
                userName: result.user.userName,
                email: result.user.email,
              },
            })),
            totalCount: filtered.length,
          },
        };
      },
      User: (body) => {
        const userId = body.variables?.['id'] as string | undefined;
        const user =
          resultsSeed.find((item) => item.user.id === userId)?.user ??
          resultsSeed[0].user;

        return {
          user: {
            __typename: 'User',
            id: user.id,
            userName: user.userName,
            email: user.email,
            role: 'USER',
            _count: {
              __typename: 'UserCount',
              results: 3,
              archivedResults: 1,
              authoredQuests: 0,
            },
          },
        };
      },
      UserActiveResultsPage: () => ({
        questResultsPage: {
          __typename: 'QuestResultPage',
          items: [],
          totalCount: 0,
        },
      }),
    });

    await page.goto(`/quests/${quest.id}`);

    await expect(
      page.getByRole('heading', { level: 1, name: quest.title })
    ).toBeVisible();
    await expect(page.locator('.qa-result-card')).toHaveCount(5);
    await expect(page.getByText('1–5 из 7')).toBeVisible();

    await page
      .getByRole('button', { name: 'Следующая страница' })
      .click();
    await expect(page.locator('.qa-result-card')).toHaveCount(2);
    await expect(page.getByText('6–7 из 7')).toBeVisible();
    await expect(page.getByText('Егор')).toBeVisible();
    await expect(page.getByText('Жанна')).toBeVisible();

    await page
      .locator('.qa-quest-card__paginator .mat-mdc-paginator-touch-target')
      .click();
    await page.getByRole('option', { name: '10' }).click();
    await expect(page.locator('.qa-result-card')).toHaveCount(7);
    await expect(page.getByText('1–7 из 7')).toBeVisible();

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page.getByRole('combobox', { name: 'Сортировка' }).selectOption({
      label: 'Баллы: меньше → больше',
    });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-result-card')).toHaveCount(7);
    await expect(page.locator('.qa-result-card').first()).toContainText('Борис');
    await expect(page.locator('.qa-result-card').first()).toContainText('Баллы: 4');

    await page
      .locator('.qa-result-card')
      .first()
      .getByRole('link', { name: 'Перейти к пользователю' })
      .click();

    await page.waitForURL('**/users/user-906');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Борис' })
    ).toBeVisible();

    await page.goto(`/quests/${quest.id}`);
    await expect(page.locator('.qa-result-card')).toHaveCount(5);

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page.getByRole('combobox', { name: 'Сортировка' }).selectOption({
      label: 'Баллы: меньше → больше',
    });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();
    await expect(page.locator('.qa-result-card').first()).toContainText('Борис');

    await page.getByRole('button', { name: 'Сбросить' }).click();
    await expect(page.locator('.qa-result-card')).toHaveCount(5);
    await expect(page.locator('.qa-result-card').first()).toContainText('Алексей');
    await expect(page.locator('.qa-result-card').first()).toContainText('Баллы: 9');

    expect(resultsRequests[0]?.variables?.['args']).toEqual({
      filter: {
        questId: quest.id,
      },
      skip: 0,
      take: 5,
      orderBy: [{ field: 'CompletedAt', direction: 'desc' }],
    });
    expect(resultsRequests[1]?.variables?.['args']).toEqual({
      filter: {
        questId: quest.id,
      },
      skip: 5,
      take: 5,
      orderBy: [{ field: 'CompletedAt', direction: 'desc' }],
    });
    expect(resultsRequests[2]?.variables?.['args']).toEqual({
      filter: {
        questId: quest.id,
      },
      skip: 0,
      take: 10,
      orderBy: [{ field: 'CompletedAt', direction: 'desc' }],
    });

    const scoreSortedRequest = resultsRequests.find(
      (request) =>
        (
          request.variables?.['args'] as
            | {
                orderBy?: Array<{
                  field?: 'CompletedAt' | 'Score';
                  direction?: 'asc' | 'desc';
                }>;
              }
            | undefined
        )?.orderBy?.[0]?.field === 'Score'
    );
    expect(scoreSortedRequest?.variables?.['args']).toEqual({
      filter: {
        questId: quest.id,
      },
      skip: 0,
      take: 10,
      orderBy: [{ field: 'Score', direction: 'asc' }],
    });

    const lastRequest = resultsRequests[resultsRequests.length - 1];
    expect(lastRequest?.variables?.['args']).toEqual({
      filter: {
        questId: quest.id,
      },
      skip: 0,
      take: 5,
      orderBy: [{ field: 'CompletedAt', direction: 'desc' }],
    });
  });

  test('ADMIN sees quest-card empty results state when a quest has no completed passes', async ({
    page,
  }) => {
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
          id: quest.id,
          title: quest.title,
          description: quest.description,
          createdAt: quest.createdAt,
          isDraft: quest.isDraft,
          author: {
            __typename: 'User',
            id: quest.author.id,
            userName: quest.author.userName,
            email: quest.author.email,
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
          canStart: true,
          status: 'AVAILABLE',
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

    await page.goto(`/quests/${quest.id}`);

    await expect(
      page.getByText('По этому квесту пока нет завершённых прохождений.')
    ).toBeVisible();
    await expect(page.locator('.qa-result-card')).toHaveCount(0);
  });
});

async function seedAdminSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-admin-quest-results-browser-token');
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

    const data = handlers[operationName](body);

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data }),
    });
  });
}
