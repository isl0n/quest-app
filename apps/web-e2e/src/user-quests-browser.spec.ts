import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => Record<string, unknown>
>;

type QuestListItem = {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  author: {
    id: string;
    userName: string;
    email: string;
  };
  _count: {
    questions: number;
  };
};

const userSession = {
  id: 'user-quests-browser',
  email: 'user@quest.app',
  userName: 'player-one',
  role: 'USER',
} as const;

const questSeed: QuestListItem[] = [
  {
    id: 'quest-user-807',
    title: 'Финальный ориентир',
    description: 'Проверка последней карточки пользовательского каталога.',
    createdAt: '2026-04-06T12:07:00.000Z',
    author: {
      id: 'author-irina',
      userName: 'Ирина',
      email: 'irina@quest.app',
    },
    _count: { questions: 4 },
  },
  {
    id: 'quest-user-806',
    title: 'Лунный атлас',
    description: 'Опубликованный квест без маршрутов в названии.',
    createdAt: '2026-04-06T12:06:00.000Z',
    author: {
      id: 'author-boris',
      userName: 'Борис',
      email: 'boris@quest.app',
    },
    _count: { questions: 3 },
  },
  {
    id: 'quest-user-805',
    title: 'Маршрут Зета',
    description: 'Квест для сортировки по названию.',
    createdAt: '2026-04-06T12:05:00.000Z',
    author: {
      id: 'author-roman',
      userName: 'Роман',
      email: 'roman@quest.app',
    },
    _count: { questions: 5 },
  },
  {
    id: 'quest-user-804',
    title: 'Полярный луч',
    description: 'Обычный опубликованный квест.',
    createdAt: '2026-04-06T12:04:00.000Z',
    author: {
      id: 'author-kate',
      userName: 'Катя',
      email: 'kate@quest.app',
    },
    _count: { questions: 2 },
  },
  {
    id: 'quest-user-803',
    title: 'Маршрут Бета',
    description: 'Средний элемент будущей выборки.',
    createdAt: '2026-04-06T12:03:00.000Z',
    author: {
      id: 'author-lena',
      userName: 'Лена',
      email: 'lena@quest.app',
    },
    _count: { questions: 4 },
  },
  {
    id: 'quest-user-802',
    title: 'Солнечный коридор',
    description: 'Опубликованный квест без нужного слова.',
    createdAt: '2026-04-06T12:02:00.000Z',
    author: {
      id: 'author-maks',
      userName: 'Макс',
      email: 'maks@quest.app',
    },
    _count: { questions: 1 },
  },
  {
    id: 'quest-user-801',
    title: 'Маршрут Альфа',
    description: 'Первый элемент пользовательской filtered-подборки.',
    createdAt: '2026-04-06T12:01:00.000Z',
    author: {
      id: 'author-alice',
      userName: 'alice',
      email: 'alice@quest.app',
    },
    _count: { questions: 2 },
  },
];

test.describe('user quests browser flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedUserSession(page);
  });

  test('USER paginates, filters, sorts, opens a quest card, and returns to the filtered catalogue', async ({
    page,
  }) => {
    const questsRequests: GraphQlBody[] = [];

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      Quests: (body) => {
        questsRequests.push(body);

        const args = body.variables?.['args'] as
          | {
              skip?: number;
              take?: number;
              orderBy?: Array<{
                field?: 'CreatedAt' | 'Title';
                direction?: 'asc' | 'desc';
              }>;
              filter?: {
                titleContains?: string;
              };
            }
          | undefined;
        const skip = typeof args?.skip === 'number' ? args.skip : 0;
        const take = typeof args?.take === 'number' ? args.take : 6;
        const orderField = args?.orderBy?.[0]?.field ?? 'CreatedAt';
        const orderDirection = args?.orderBy?.[0]?.direction ?? 'desc';
        const titleContains =
          args?.filter?.titleContains?.trim().toLowerCase() ?? '';

        const filtered = questSeed.filter((quest) =>
          titleContains
            ? quest.title.toLowerCase().includes(titleContains)
            : true
        );

        const sorted = [...filtered].sort((left, right) => {
          const direction = orderDirection === 'asc' ? 1 : -1;

          if (orderField === 'Title') {
            return left.title.localeCompare(right.title, 'ru') * direction;
          }

          return (
            (new Date(left.createdAt).getTime() -
              new Date(right.createdAt).getTime()) * direction
          );
        });

        return {
          questsPage: {
            __typename: 'QuestPage',
            items: sorted.slice(skip, skip + take).map((quest) => ({
              __typename: 'Quest',
              id: quest.id,
              title: quest.title,
              description: quest.description,
              createdAt: quest.createdAt,
              isDraft: false,
              author: {
                __typename: 'User',
                id: quest.author.id,
                userName: quest.author.userName,
              },
              _count: {
                __typename: 'QuestCountOutputType',
                questions: quest._count.questions,
              },
            })),
            totalCount: filtered.length,
          },
        };
      },
      Quest: (body) => {
        const questId = body.variables?.['id'] as string | undefined;
        const quest =
          questSeed.find((item) => item.id === questId) ?? questSeed[0];

        return {
          quest: {
            __typename: 'Quest',
            id: quest.id,
            title: quest.title,
            description: quest.description,
            createdAt: quest.createdAt,
            isDraft: false,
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
        };
      },
      QuestPassStatus: (body) => ({
        questPassStatus: {
          __typename: 'QuestPassStatusDto',
          questId:
            (body.variables?.['id'] as string | undefined) ?? questSeed[0].id,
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

    await page.goto('/quests');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Квесты' })
    ).toBeVisible();
    await expect(page.locator('.qa-quests-list__card')).toHaveCount(6);
    await expect(page.getByText('1–6 из 7')).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Импортировать' })
    ).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: 'Добавить квест' })
    ).toHaveCount(0);

    await page.getByRole('button', { name: 'Следующая страница' }).click();
    await expect(page.locator('.qa-quests-list__card')).toHaveCount(1);
    await expect(page.getByText('7–7 из 7')).toBeVisible();
    await expect(page.getByText('Маршрут Альфа')).toBeVisible();

    await page
      .locator('.qa-quests-list__paginator .mat-mdc-paginator-touch-target')
      .click();
    await page.getByRole('option', { name: '12' }).click();
    await expect(page.locator('.qa-quests-list__card')).toHaveCount(7);
    await expect(page.getByText('1–7 из 7')).toBeVisible();

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page
      .getByRole('textbox', { name: 'Поиск по названию' })
      .fill('  маршрут  ');
    await page.getByRole('combobox', { name: 'Сортировка' }).selectOption({
      label: 'По названию: Я → А',
    });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-quests-list__card')).toHaveCount(3);
    const titles = (
      await page.locator('.qa-quests-list__card h2').allTextContents()
    ).map((title) => title.trim());
    expect(titles).toEqual([
      'Маршрут Зета',
      'Маршрут Бета',
      'Маршрут Альфа',
    ]);

    await page
      .getByRole('link', { name: 'Открыть квест «Маршрут Бета»' })
      .click();

    await page.waitForURL('**/quests/quest-user-803');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Маршрут Бета' })
    ).toBeVisible();
    const questMetaList = page.locator('.qa-quest-card__meta').locator('..');
    await expect(questMetaList.getByText('Автор', { exact: true })).toBeVisible();
    await expect(questMetaList.getByText('Лена', { exact: true })).toBeVisible();
    await expect(page.getByText('Вы ещё не проходили этот квест.')).toBeVisible();

    await page
      .getByRole('link', { name: 'Вернуться к списку квестов' })
      .click();

    await page.waitForURL('**/quests');
    await expect(page.locator('.qa-quests-list__card')).toHaveCount(3);
    await expect(
      page.getByRole('link', { name: 'Открыть квест «Маршрут Бета»' })
    ).toBeVisible();

    expect(questsRequests[0]?.variables?.['args']).toEqual({
      skip: 0,
      take: 6,
      orderBy: [{ field: 'CreatedAt', direction: 'desc' }],
    });
    expect(questsRequests[1]?.variables?.['args']).toEqual({
      skip: 6,
      take: 6,
      orderBy: [{ field: 'CreatedAt', direction: 'desc' }],
    });
    expect(questsRequests[2]?.variables?.['args']).toEqual({
      skip: 0,
      take: 12,
      orderBy: [{ field: 'CreatedAt', direction: 'desc' }],
    });

    const filteredRequest = questsRequests.find(
      (request) =>
        (
          request.variables?.['args'] as
            | { filter?: { titleContains?: string } }
            | undefined
        )?.filter?.titleContains === 'маршрут'
    );
    expect(filteredRequest?.variables?.['args']).toEqual({
      skip: 0,
      take: 12,
      orderBy: [{ field: 'Title', direction: 'desc' }],
      filter: {
        titleContains: 'маршрут',
      },
    });

    const lastRequest = questsRequests[questsRequests.length - 1];
    expect(lastRequest?.variables?.['args']).toEqual({
      skip: 0,
      take: 12,
      orderBy: [{ field: 'Title', direction: 'desc' }],
      filter: {
        titleContains: 'маршрут',
      },
    });
  });

  test('USER gets catalogue empty state and can reset filters back to the default list', async ({
    page,
  }) => {
    const questsRequests: GraphQlBody[] = [];

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      Quests: (body) => {
        questsRequests.push(body);

        const args = body.variables?.['args'] as
          | {
              filter?: {
                titleContains?: string;
              };
            }
          | undefined;
        const titleContains =
          args?.filter?.titleContains?.trim().toLowerCase() ?? '';
        const filtered = questSeed.filter((quest) =>
          titleContains
            ? quest.title.toLowerCase().includes(titleContains)
            : true
        );

        return {
          questsPage: {
            __typename: 'QuestPage',
            items: filtered.slice(0, 6).map((quest) => ({
              __typename: 'Quest',
              id: quest.id,
              title: quest.title,
              description: quest.description,
              createdAt: quest.createdAt,
              isDraft: false,
              author: {
                __typename: 'User',
                id: quest.author.id,
                userName: quest.author.userName,
              },
              _count: {
                __typename: 'QuestCountOutputType',
                questions: quest._count.questions,
              },
            })),
            totalCount: filtered.length,
          },
        };
      },
    });

    await page.goto('/quests');

    await expect(page.locator('.qa-quests-list__card')).toHaveCount(6);

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page
      .getByRole('textbox', { name: 'Поиск по названию' })
      .fill('несуществующий квест');
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.getByText('Квесты не найдены')).toBeVisible();
    await expect(
      page.getByText('Попробуйте изменить поиск или сбросить фильтры.')
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Импортировать' })
    ).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: 'Добавить квест' })
    ).toHaveCount(0);

    await page.getByRole('button', { name: 'Сбросить фильтры' }).click();

    await expect(page.locator('.qa-quests-list__card')).toHaveCount(6);
    await expect(page.getByText('1–6 из 7')).toBeVisible();

    expect(questsRequests[0]?.variables?.['args']).toEqual({
      skip: 0,
      take: 6,
      orderBy: [{ field: 'CreatedAt', direction: 'desc' }],
    });
    expect(questsRequests[1]?.variables?.['args']).toEqual({
      skip: 0,
      take: 6,
      orderBy: [{ field: 'CreatedAt', direction: 'desc' }],
      filter: {
        titleContains: 'несуществующий квест',
      },
    });
    expect(questsRequests[2]?.variables?.['args']).toEqual({
      skip: 0,
      take: 6,
      orderBy: [{ field: 'CreatedAt', direction: 'desc' }],
    });
  });
});

async function seedUserSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-user-quests-browser-token');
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
