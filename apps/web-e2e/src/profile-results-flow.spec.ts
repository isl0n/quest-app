import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => Record<string, unknown>
>;

type ProfileResult = {
  id: string;
  completedAt: string;
  score: number;
  questId: string;
  questTitle: string;
};

const userSession = {
  id: 'user-profile-1',
  email: 'profile-user@quest.app',
  userName: 'profile-player',
  role: 'USER',
} as const;

const quests = {
  alpha: {
    id: 'quest-alpha',
    title: 'Альфа маршрут',
    description: 'Навигация по стартовым секторам.',
  },
  beta: {
    id: 'quest-beta',
    title: 'Бета орбита',
    description: 'Проверка стыковки и орбитального манёвра.',
  },
  gamma: {
    id: 'quest-gamma',
    title: 'Гамма протокол',
    description: 'Финальная проверка перед вылетом.',
  },
} as const;

const profileResultsSeed: ProfileResult[] = [
  {
    id: 'result-01',
    completedAt: '2026-04-05T12:00:00.000Z',
    score: 9,
    questId: quests.gamma.id,
    questTitle: quests.gamma.title,
  },
  {
    id: 'result-02',
    completedAt: '2026-04-04T12:00:00.000Z',
    score: 8,
    questId: quests.beta.id,
    questTitle: quests.beta.title,
  },
  {
    id: 'result-03',
    completedAt: '2026-04-03T12:00:00.000Z',
    score: 7,
    questId: quests.alpha.id,
    questTitle: quests.alpha.title,
  },
  {
    id: 'result-04',
    completedAt: '2026-04-02T12:00:00.000Z',
    score: 8,
    questId: quests.gamma.id,
    questTitle: quests.gamma.title,
  },
  {
    id: 'result-05',
    completedAt: '2026-04-01T12:00:00.000Z',
    score: 6,
    questId: quests.beta.id,
    questTitle: quests.beta.title,
  },
  {
    id: 'result-06',
    completedAt: '2026-03-31T12:00:00.000Z',
    score: 10,
    questId: quests.alpha.id,
    questTitle: quests.alpha.title,
  },
  {
    id: 'result-07',
    completedAt: '2026-03-30T12:00:00.000Z',
    score: 5,
    questId: quests.gamma.id,
    questTitle: quests.gamma.title,
  },
  {
    id: 'result-08',
    completedAt: '2026-03-29T12:00:00.000Z',
    score: 4,
    questId: quests.beta.id,
    questTitle: quests.beta.title,
  },
  {
    id: 'result-09',
    completedAt: '2026-03-28T12:00:00.000Z',
    score: 9,
    questId: quests.alpha.id,
    questTitle: quests.alpha.title,
  },
  {
    id: 'result-10',
    completedAt: '2026-03-27T12:00:00.000Z',
    score: 7,
    questId: quests.gamma.id,
    questTitle: quests.gamma.title,
  },
  {
    id: 'result-11',
    completedAt: '2026-03-26T12:00:00.000Z',
    score: 8,
    questId: quests.beta.id,
    questTitle: quests.beta.title,
  },
  {
    id: 'result-12',
    completedAt: '2026-03-25T12:00:00.000Z',
    score: 6,
    questId: quests.alpha.id,
    questTitle: quests.alpha.title,
  },
];

test.describe('profile results flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedUserSession(page);
  });

  test('USER filters, sorts, expands, and opens a quest from profile results', async ({
    page,
  }) => {
    const myResultsRequests: GraphQlBody[] = [];

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      MyQuestTotalResults: (body) => {
        myResultsRequests.push(body);

        const args = body.variables?.['args'] as
          | { take?: number; questId?: string }
          | undefined;
        const take = typeof args?.take === 'number' ? args.take : 10;
        const questId = typeof args?.questId === 'string' ? args.questId : null;

        const filtered = profileResultsSeed.filter((item) =>
          questId ? item.questId === questId : true
        );

        return {
          myQuestTotalResults: filtered.slice(0, take).map((item) => ({
            __typename: 'QuestResult',
            id: item.id,
            completedAt: item.completedAt,
            score: item.score,
            questId: item.questId,
            quest: {
              __typename: 'Quest',
              title: item.questTitle,
            },
          })),
        };
      },
      Quest: (body) => {
        const questId = body.variables?.['id'] as string | undefined;
        const quest =
          Object.values(quests).find((item) => item.id === questId) ?? quests.alpha;

        return {
          quest: {
            __typename: 'Quest',
            id: quest.id,
            title: quest.title,
            description: quest.description,
            createdAt: '2026-03-20T09:00:00.000Z',
            isDraft: false,
            author: {
              __typename: 'User',
              id: 'author-quest-1',
              userName: 'captain',
              email: 'captain@quest.app',
            },
            _count: {
              __typename: 'QuestCountOutputType',
              questions: 3,
            },
          },
        };
      },
      QuestPassStatus: (body) => {
        const questId = body.variables?.['questId'] as string | undefined;
        const latestResult =
          profileResultsSeed.find((item) => item.questId === questId) ?? null;

        return {
          questPassStatus: {
            __typename: 'QuestPassStatusDto',
            questId: questId ?? quests.alpha.id,
            canStart: false,
            status: 'ALREADY_COMPLETED',
            persistedOnComplete: true,
            existingResultId: latestResult?.id ?? null,
          },
        };
      },
      QuestCardResultsPage: (body) => {
        const args = body.variables?.['args'] as
          | { questId?: string }
          | undefined;
        const questId = args?.questId ?? quests.alpha.id;
        const latestResult =
          profileResultsSeed.find((item) => item.questId === questId) ?? profileResultsSeed[0];

        return {
          questResultsPage: {
            __typename: 'QuestResultPage',
            items: [
              {
                __typename: 'QuestResult',
                id: latestResult.id,
                completedAt: latestResult.completedAt,
                score: latestResult.score,
                user: {
                  __typename: 'User',
                  id: userSession.id,
                  userName: userSession.userName,
                  email: userSession.email,
                },
              },
            ],
            totalCount: 1,
          },
        };
      },
    });

    await page.goto('/profile');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' })
    ).toBeVisible();
    await expect(page.getByText(userSession.userName)).toBeVisible();
    await expect(page.locator('.qa-result-card')).toHaveCount(10);

    const initialTitles = await page.locator('.qa-result-card__title').allTextContents();
    expect(initialTitles[0]).toBe(quests.gamma.title);

    await page.getByRole('button', { name: 'Показать ещё' }).click();
    await expect(page.locator('.qa-result-card')).toHaveCount(12);

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page
      .getByRole('combobox', { name: 'Сортировка' })
      .selectOption({ label: 'По названию квеста: А → Я' });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-result-card__title').first()).toHaveText(
      quests.alpha.title
    );

    await page
      .getByRole('combobox', { name: 'Квест' })
      .selectOption({ label: quests.beta.title });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-result-card')).toHaveCount(4);
    await expect(
      page.locator('.qa-result-card__title', { hasText: quests.beta.title })
    ).toHaveCount(4);

    await page.getByRole('link', { name: 'Открыть квест' }).first().click();

    await page.waitForURL(`**/quests/${quests.beta.id}`);
    await expect(
      page.getByRole('heading', { level: 1, name: quests.beta.title })
    ).toBeVisible();
    await expect(
      page.getByRole('heading', {
        level: 3,
        name: 'Ваш последний результат',
      })
    ).toBeVisible();

    expect(myResultsRequests[0]?.variables?.['args']).toEqual({ take: 10 });
    expect(myResultsRequests[1]?.variables?.['args']).toEqual({ take: 20 });
    expect(myResultsRequests[2]?.variables?.['args']).toEqual({ take: 20 });
    expect(myResultsRequests[3]?.variables?.['args']).toEqual({
      take: 10,
      questId: quests.beta.id,
    });
  });
});

async function seedUserSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-profile-token');
    localStorage.setItem('qa.me', JSON.stringify(session));
  }, userSession);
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
