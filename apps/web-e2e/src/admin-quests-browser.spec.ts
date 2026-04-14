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
  isDraft: boolean;
  author: {
    id: string;
    userName: string;
    email: string;
  };
  _count: {
    questions: number;
  };
};

const adminSession = {
  id: 'admin-quests-browser',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

const questSeed: QuestListItem[] = [
  {
    id: 'quest-807',
    title: 'Финальный рубеж',
    description: 'Проверка последней карточки каталога.',
    createdAt: '2026-04-06T12:07:00.000Z',
    isDraft: false,
    author: {
      id: 'author-irina',
      userName: 'Ирина',
      email: 'irina@quest.app',
    },
    _count: { questions: 4 },
  },
  {
    id: 'quest-806',
    title: 'Орбита Омега',
    description: 'Черновик для административного сценария.',
    createdAt: '2026-04-06T12:06:00.000Z',
    isDraft: true,
    author: {
      id: 'author-alice',
      userName: 'alice',
      email: 'alice@quest.app',
    },
    _count: { questions: 3 },
  },
  {
    id: 'quest-805',
    title: 'Астероидный атлас',
    description: 'Опубликованный квест без фильтра по орбите.',
    createdAt: '2026-04-06T12:05:00.000Z',
    isDraft: false,
    author: {
      id: 'author-boris',
      userName: 'Борис',
      email: 'boris@quest.app',
    },
    _count: { questions: 2 },
  },
  {
    id: 'quest-804',
    title: 'Орбита Альфа',
    description: 'Черновик, который потом будет удалён.',
    createdAt: '2026-04-06T12:04:00.000Z',
    isDraft: true,
    author: {
      id: 'author-alice',
      userName: 'alice',
      email: 'alice@quest.app',
    },
    _count: { questions: 5 },
  },
  {
    id: 'quest-803',
    title: 'Полярный луч',
    description: 'Обычный опубликованный квест.',
    createdAt: '2026-04-06T12:03:00.000Z',
    isDraft: false,
    author: {
      id: 'author-kate',
      userName: 'Катя',
      email: 'kate@quest.app',
    },
    _count: { questions: 4 },
  },
  {
    id: 'quest-802',
    title: 'Орбита Бета',
    description: 'Опубликованный квест по орбите.',
    createdAt: '2026-04-06T12:02:00.000Z',
    isDraft: false,
    author: {
      id: 'author-roman',
      userName: 'Роман',
      email: 'roman@quest.app',
    },
    _count: { questions: 1 },
  },
  {
    id: 'quest-801',
    title: 'Космический маяк',
    description: 'Первый элемент общего списка.',
    createdAt: '2026-04-06T12:01:00.000Z',
    isDraft: false,
    author: {
      id: 'author-lena',
      userName: 'Лена',
      email: 'lena@quest.app',
    },
    _count: { questions: 2 },
  },
];

test.describe('admin quests browser flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
  });

  test('ADMIN filters, sorts, browses, and deletes quests from the catalogue', async ({
    page,
  }) => {
    const questsRequests: GraphQlBody[] = [];
    const deleteRequests: GraphQlBody[] = [];
    let quests = [...questSeed];

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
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
                isDraft?: boolean;
              };
            }
          | undefined;
        const skip = typeof args?.skip === 'number' ? args.skip : 0;
        const take = typeof args?.take === 'number' ? args.take : 6;
        const orderField = args?.orderBy?.[0]?.field ?? 'CreatedAt';
        const orderDirection = args?.orderBy?.[0]?.direction ?? 'desc';
        const titleContains =
          args?.filter?.titleContains?.trim().toLowerCase() ?? '';
        const isDraft = args?.filter?.isDraft;

        const filtered = quests.filter((quest) => {
          if (
            titleContains &&
            !quest.title.toLowerCase().includes(titleContains)
          ) {
            return false;
          }

          if (typeof isDraft === 'boolean' && quest.isDraft !== isDraft) {
            return false;
          }

          return true;
        });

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

        const items = sorted.slice(skip, skip + take);

        return {
          questsPage: {
            __typename: 'QuestPage',
            items: items.map((quest) => ({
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
          quests.find((item) => item.id === questId) ??
          quests[0] ??
          questSeed[0];

        return {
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
        };
      },
      QuestPassStatus: (body) => ({
        questPassStatus: {
          __typename: 'QuestPassStatusDto',
          questId:
            (body.variables?.['id'] as string | undefined) ?? 'quest-missing',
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
      User: (body) => {
        const userId = body.variables?.['id'] as string | undefined;
        const author =
          quests.find((item) => item.author.id === userId)?.author ??
          questSeed[0].author;

        return {
          user: {
            __typename: 'User',
            id: author.id,
            userName: author.userName,
            email: author.email,
            role: 'ADMIN',
            _count: {
              __typename: 'UserCount',
              results: 0,
              archivedResults: 0,
              authoredQuests: quests.filter((item) => item.author.id === author.id)
                .length,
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
      QuestDelete: (body) => {
        deleteRequests.push(body);

        const questId = body.variables?.['id'] as string | undefined;
        const deletedQuest =
          quests.find((item) => item.id === questId) ??
          quests[0] ??
          questSeed[0];

        quests = quests.filter((item) => item.id !== deletedQuest.id);

        return {
          questDelete: {
            __typename: 'Quest',
            id: deletedQuest.id,
            title: deletedQuest.title,
            description: deletedQuest.description,
            createdAt: deletedQuest.createdAt,
            isDraft: deletedQuest.isDraft,
          },
        };
      },
    });

    await page.goto('/quests');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Квесты' })
    ).toBeVisible();
    await expect(page.locator('.qa-quests-list__card')).toHaveCount(6);
    await expect(page.getByText('1–6 из 7')).toBeVisible();

    await page.getByRole('button', { name: 'Следующая страница' }).click();
    await expect(page.locator('.qa-quests-list__card')).toHaveCount(1);
    await expect(page.getByText('7–7 из 7')).toBeVisible();
    await expect(page.getByText('Космический маяк')).toBeVisible();

    await page
      .locator('.qa-quests-list__paginator .mat-mdc-paginator-touch-target')
      .click();
    await page.getByRole('option', { name: '12' }).click();
    await expect(page.locator('.qa-quests-list__card')).toHaveCount(7);
    await expect(page.getByText('1–7 из 7')).toBeVisible();

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page
      .getByRole('textbox', { name: 'Поиск по названию' })
      .fill('  Орбита  ');
    await page.getByRole('combobox', { name: 'Сортировка' }).selectOption({
      label: 'По названию: А → Я',
    });
    await page.getByRole('combobox', { name: 'Статус' }).selectOption({
      label: 'Только черновики',
    });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-quests-list__card')).toHaveCount(2);
    const titles = (
      await page.locator('.qa-quests-list__card h2').allTextContents()
    ).map((title) => title.trim());
    expect(titles).toEqual(['Орбита Альфа', 'Орбита Омега']);

    await page
      .getByRole('link', { name: 'Открыть квест «Орбита Альфа»' })
      .click();

    await page.waitForURL('**/quests/quest-804');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Орбита Альфа' })
    ).toBeVisible();
    await expect(page.getByText('Черновик', { exact: true })).toBeVisible();

    await page.getByRole('link', { name: 'alice' }).click();

    await page.waitForURL('**/users/author-alice');
    await expect(
      page.getByRole('heading', { level: 1, name: 'alice' })
    ).toBeVisible();

    await page.goto('/quests');
    await expect(page.locator('.qa-quests-list__card')).toHaveCount(2);
    await expect(
      page.getByRole('link', { name: 'Открыть квест «Орбита Альфа»' })
    ).toBeVisible();

    await page
      .getByRole('link', { name: 'Открыть квест «Орбита Альфа»' })
      .click();

    await page.waitForURL('**/quests/quest-804');
    await page.getByRole('button', { name: 'Удалить квест' }).click();

    await expect(
      page.getByRole('heading', { level: 2, name: 'Удалить квест?' })
    ).toBeVisible();
    await expect(
      page.getByText('Квест «Орбита Альфа» будет удалён.')
    ).toBeVisible();
    await page
      .locator('.qa-quest-delete-dialog__actions')
      .getByRole('button', { name: 'Удалить квест' })
      .click();

    await page.waitForURL('**/quests');
    await expect(page.locator('.qa-quests-list__card')).toHaveCount(1);
    await expect(
      page.getByRole('link', { name: 'Открыть квест «Орбита Альфа»' })
    ).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: 'Открыть квест «Орбита Омега»' })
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
            | { filter?: { titleContains?: string; isDraft?: boolean } }
            | undefined
        )?.filter?.titleContains === 'Орбита'
    );
    expect(filteredRequest?.variables?.['args']).toEqual({
      skip: 0,
      take: 12,
      orderBy: [{ field: 'Title', direction: 'asc' }],
      filter: {
        titleContains: 'Орбита',
        isDraft: true,
      },
    });

    expect(deleteRequests).toHaveLength(1);
    expect(deleteRequests[0]?.variables).toEqual({
      id: 'quest-804',
    });

    const lastQuestsRequest = questsRequests[questsRequests.length - 1];
    expect(lastQuestsRequest?.variables?.['args']).toEqual({
      skip: 0,
      take: 12,
      orderBy: [{ field: 'Title', direction: 'asc' }],
      filter: {
        titleContains: 'Орбита',
        isDraft: true,
      },
    });
  });

  test('ADMIN gets quests empty state and can reset filters back to the default catalogue', async ({
    page,
  }) => {
    const questsRequests: GraphQlBody[] = [];

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      Quests: (body) => {
        questsRequests.push(body);

        const args = body.variables?.['args'] as
          | {
              filter?: {
                titleContains?: string;
                isDraft?: boolean;
              };
            }
          | undefined;
        const titleContains =
          args?.filter?.titleContains?.trim().toLowerCase() ?? '';
        const isDraft = args?.filter?.isDraft;
        const filtered = questSeed.filter((quest) => {
          if (
            titleContains &&
            !quest.title.toLowerCase().includes(titleContains)
          ) {
            return false;
          }

          if (typeof isDraft === 'boolean' && quest.isDraft !== isDraft) {
            return false;
          }

          return true;
        });

        return {
          questsPage: {
            __typename: 'QuestPage',
            items: filtered.slice(0, 6).map((quest) => ({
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
      .fill('несуществующая орбита');
    await page.getByRole('combobox', { name: 'Статус' }).selectOption({
      label: 'Только черновики',
    });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.getByText('Квесты не найдены')).toBeVisible();
    await expect(
      page.getByText('Попробуйте изменить поиск или сбросить фильтры.')
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Импортировать' })).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Добавить квест' })
    ).toBeVisible();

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
        titleContains: 'несуществующая орбита',
        isDraft: true,
      },
    });
    expect(questsRequests[2]?.variables?.['args']).toEqual({
      skip: 0,
      take: 6,
      orderBy: [{ field: 'CreatedAt', direction: 'desc' }],
    });
  });
});

async function seedAdminSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-admin-quests-browser-token');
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
