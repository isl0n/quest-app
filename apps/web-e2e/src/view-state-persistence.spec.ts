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

type ArchiveItem = {
  id: string;
  score: number;
  completedAt: string;
  archivedAt: string;
  reason: string | null;
  user: {
    id: string;
    userName: string;
  };
  quest: {
    id: string;
    title: string;
  };
  archivedBy: {
    userName: string;
  } | null;
};

const userSession = {
  id: 'view-state-user',
  email: 'view-state-user@quest.app',
  userName: 'state-user',
  role: 'USER',
} as const;

const adminSession = {
  id: 'view-state-admin',
  email: 'view-state-admin@quest.app',
  userName: 'state-admin',
  role: 'ADMIN',
} as const;

const questSeed: QuestListItem[] = [
  {
    id: 'quest-view-804',
    title: 'Полярный луч',
    description: 'Квест без целевого слова.',
    createdAt: '2026-04-06T12:04:00.000Z',
    author: {
      id: 'author-804',
      userName: 'Катя',
      email: 'katya@quest.app',
    },
    _count: { questions: 2 },
  },
  {
    id: 'quest-view-803',
    title: 'Маршрут Зета',
    description: 'Квест для сохранения сортировки.',
    createdAt: '2026-04-06T12:03:00.000Z',
    author: {
      id: 'author-803',
      userName: 'Роман',
      email: 'roman@quest.app',
    },
    _count: { questions: 5 },
  },
  {
    id: 'quest-view-802',
    title: 'Маршрут Бета',
    description: 'Второй квест в отфильтрованной выдаче.',
    createdAt: '2026-04-06T12:02:00.000Z',
    author: {
      id: 'author-802',
      userName: 'Лена',
      email: 'lena@quest.app',
    },
    _count: { questions: 4 },
  },
  {
    id: 'quest-view-801',
    title: 'Маршрут Альфа',
    description: 'Первый квест в отфильтрованной выдаче.',
    createdAt: '2026-04-06T12:01:00.000Z',
    author: {
      id: 'author-801',
      userName: 'Алиса',
      email: 'alice@quest.app',
    },
    _count: { questions: 3 },
  },
];

const archiveSeed: ArchiveItem[] = [
  {
    id: 'archive-view-704',
    score: 8,
    completedAt: '2026-04-03T09:00:00.000Z',
    archivedAt: '2026-04-06T12:04:00.000Z',
    reason: 'истёк срок',
    user: { id: 'user-704', userName: 'Катя' },
    quest: { id: 'quest-704', title: 'Дальний коридор' },
    archivedBy: { userName: 'admin' },
  },
  {
    id: 'archive-view-703',
    score: 6,
    completedAt: '2026-04-02T09:00:00.000Z',
    archivedAt: '2026-04-06T12:03:00.000Z',
    reason: 'дубликат',
    user: { id: 'user-703', userName: 'Роман' },
    quest: { id: 'quest-703', title: 'Альфа маршрут' },
    archivedBy: { userName: 'alice' },
  },
  {
    id: 'archive-view-702',
    score: 9,
    completedAt: '2026-04-01T09:00:00.000Z',
    archivedAt: '2026-04-06T12:02:00.000Z',
    reason: 'ручная проверка',
    user: { id: 'user-702', userName: 'Роман' },
    quest: { id: 'quest-702', title: 'Бета орбита' },
    archivedBy: { userName: 'admin' },
  },
  {
    id: 'archive-view-701',
    score: 5,
    completedAt: '2026-03-31T09:00:00.000Z',
    archivedAt: '2026-04-06T12:01:00.000Z',
    reason: 'дубликат',
    user: { id: 'user-701', userName: 'Роман' },
    quest: { id: 'quest-701', title: 'Альфа маршрут' },
    archivedBy: { userName: 'alice' },
  },
];

test.describe('view state persistence flow', () => {
  test('USER keeps quests catalogue filters and sorting after a hard reload', async ({
    page,
  }) => {
    const questsRequests: GraphQlBody[] = [];

    await seedSession(page, userSession, 'e2e-view-state-user-token');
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
    });

    await page.goto('/quests');

    await expect(page.locator('.qa-quests-list__card')).toHaveCount(4);

    await page
      .locator('.qa-quests-list__paginator .mat-mdc-paginator-touch-target')
      .click();
    await page.getByRole('option', { name: '12' }).click();

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page
      .getByRole('textbox', { name: 'Поиск по названию' })
      .fill('  маршрут  ');
    await page.getByRole('combobox', { name: 'Сортировка' }).selectOption({
      label: 'По названию: Я → А',
    });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-quests-list__card')).toHaveCount(3);
    await expect(page.getByText('1–3 из 3')).toBeVisible();

    const filteredTitles = (
      await page.locator('.qa-quests-list__card h2').allTextContents()
    ).map((title) => title.trim());
    expect(filteredTitles).toEqual([
      'Маршрут Зета',
      'Маршрут Бета',
      'Маршрут Альфа',
    ]);

    await page.reload();

    await expect(page.locator('.qa-quests-list__card')).toHaveCount(3);
    await expect(page.getByText('1–3 из 3')).toBeVisible();

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await expect(
      page.getByRole('textbox', { name: 'Поиск по названию' })
    ).toHaveValue('  маршрут  ');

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

  test('ADMIN keeps archive filters and page size after a hard reload', async ({
    page,
  }) => {
    const archiveRequests: GraphQlBody[] = [];

    await seedSession(page, adminSession, 'e2e-view-state-admin-token');
    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...adminSession,
        },
      }),
      QuestResultArchives: (body) => {
        archiveRequests.push(body);

        const args = body.variables?.['args'] as
          | {
              skip?: number;
              take?: number;
              orderBy?: Array<{
                field?: 'ArchivedAt' | 'CompletedAt' | 'Score' | 'Id';
                direction?: 'asc' | 'desc';
              }>;
              filter?: {
                userNameContains?: string;
                archivedByUserNameContains?: string;
                reasonContains?: string;
              };
            }
          | undefined;
        const skip = typeof args?.skip === 'number' ? args.skip : 0;
        const take = typeof args?.take === 'number' ? args.take : 5;
        const orderField = args?.orderBy?.[0]?.field ?? 'ArchivedAt';
        const orderDirection = args?.orderBy?.[0]?.direction ?? 'desc';
        const userNameContains =
          args?.filter?.userNameContains?.trim().toLowerCase() ?? '';
        const archivedByContains =
          args?.filter?.archivedByUserNameContains?.trim().toLowerCase() ?? '';
        const reasonContains =
          args?.filter?.reasonContains?.trim().toLowerCase() ?? '';

        const filtered = archiveSeed.filter((item) => {
          if (
            userNameContains &&
            !item.user.userName.toLowerCase().includes(userNameContains)
          ) {
            return false;
          }

          if (
            archivedByContains &&
            !(item.archivedBy?.userName.toLowerCase() ?? '').includes(
              archivedByContains
            )
          ) {
            return false;
          }

          if (
            reasonContains &&
            !(item.reason?.toLowerCase() ?? '').includes(reasonContains)
          ) {
            return false;
          }

          return true;
        });

        const sorted = [...filtered].sort((left, right) => {
          const direction = orderDirection === 'asc' ? 1 : -1;

          switch (orderField) {
            case 'CompletedAt':
              return (
                (new Date(left.completedAt).getTime() -
                  new Date(right.completedAt).getTime()) * direction
              );
            case 'Score':
              return (left.score - right.score) * direction;
            case 'Id':
              return left.id.localeCompare(right.id) * direction;
            default:
              return (
                (new Date(left.archivedAt).getTime() -
                  new Date(right.archivedAt).getTime()) * direction
              );
          }
        });

        return {
          questResultArchivesPage: {
            __typename: 'QuestResultArchivePage',
            items: sorted.slice(skip, skip + take).map((item) => ({
              __typename: 'QuestResultArchive',
              id: item.id,
              score: item.score,
              completedAt: item.completedAt,
              archivedAt: item.archivedAt,
              reason: item.reason,
              user: {
                __typename: 'User',
                id: item.user.id,
                userName: item.user.userName,
              },
              quest: {
                __typename: 'Quest',
                id: item.quest.id,
                title: item.quest.title,
              },
              archivedBy: item.archivedBy
                ? {
                    __typename: 'User',
                    userName: item.archivedBy.userName,
                  }
                : null,
            })),
            totalCount: filtered.length,
          },
        };
      },
    });

    await page.goto('/archive');

    await expect(page.locator('.qa-archive__item-card')).toHaveCount(4);

    await page
      .locator('.qa-archive__paginator .mat-mdc-paginator-touch-target')
      .click();
    await page.getByRole('option', { name: '10' }).click();

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page
      .getByRole('textbox', { name: 'Имя пользователя' })
      .fill('  Роман  ');
    await page.getByRole('textbox', { name: 'Архивировал' }).fill('alice');
    await page.getByRole('textbox', { name: 'Причина содержит' }).fill('дубликат');
    await page.getByRole('combobox', { name: 'Сортировка' }).selectOption({
      label: 'По баллам: меньше → больше',
    });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-archive__item-card')).toHaveCount(2);
    await expect(page.getByText('1–2 из 2')).toBeVisible();

    await page.reload();

    await expect(page.locator('.qa-archive__item-card')).toHaveCount(2);
    await expect(page.getByText('1–2 из 2')).toBeVisible();

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await expect(
      page.getByRole('textbox', { name: 'Имя пользователя' })
    ).toHaveValue('  Роман  ');
    await expect(
      page.getByRole('textbox', { name: 'Архивировал' })
    ).toHaveValue('alice');
    await expect(
      page.getByRole('textbox', { name: 'Причина содержит' })
    ).toHaveValue('дубликат');

    const lastRequest = archiveRequests[archiveRequests.length - 1];
    expect(lastRequest?.variables?.['args']).toEqual({
      skip: 0,
      take: 10,
      orderBy: [{ field: 'Score', direction: 'asc' }],
      filter: {
        userNameContains: 'Роман',
        archivedByUserNameContains: 'alice',
        reasonContains: 'дубликат',
      },
    });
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

    const data = handlers[operationName](body);

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data }),
    });
  });
}
