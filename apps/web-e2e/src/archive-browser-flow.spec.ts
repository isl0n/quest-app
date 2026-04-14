import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => Record<string, unknown>
>;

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

const adminSession = {
  id: 'admin-archive-browser',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

const archiveSeed: ArchiveItem[] = [
  {
    id: 'archive-707',
    score: 4,
    completedAt: '2026-04-04T09:00:00.000Z',
    archivedAt: '2026-04-06T12:07:00.000Z',
    reason: 'истёк срок',
    user: { id: 'user-roman', userName: 'Роман' },
    quest: { id: 'quest-beta', title: 'Бета орбита' },
    archivedBy: { userName: 'alice' },
  },
  {
    id: 'archive-706',
    score: 10,
    completedAt: '2026-04-03T09:00:00.000Z',
    archivedAt: '2026-04-06T12:06:00.000Z',
    reason: 'ручная проверка',
    user: { id: 'user-irina', userName: 'Ирина' },
    quest: { id: 'quest-alpha', title: 'Альфа маршрут' },
    archivedBy: { userName: 'admin' },
  },
  {
    id: 'archive-705',
    score: 6,
    completedAt: '2026-04-02T09:00:00.000Z',
    archivedAt: '2026-04-06T12:05:00.000Z',
    reason: 'дубликат',
    user: { id: 'user-roman', userName: 'Роман' },
    quest: { id: 'quest-alpha', title: 'Альфа маршрут' },
    archivedBy: { userName: 'alice' },
  },
  {
    id: 'archive-704',
    score: 7,
    completedAt: '2026-04-01T09:00:00.000Z',
    archivedAt: '2026-04-06T12:04:00.000Z',
    reason: null,
    user: { id: 'user-kate', userName: 'Катя' },
    quest: { id: 'quest-gamma', title: 'Гамма протокол' },
    archivedBy: null,
  },
  {
    id: 'archive-703',
    score: 8,
    completedAt: '2026-03-31T09:00:00.000Z',
    archivedAt: '2026-04-06T12:03:00.000Z',
    reason: 'истёк срок',
    user: { id: 'user-maks', userName: 'Макс' },
    quest: { id: 'quest-delta', title: 'Дельта сигнал' },
    archivedBy: { userName: 'alice' },
  },
  {
    id: 'archive-702',
    score: 9,
    completedAt: '2026-03-30T09:00:00.000Z',
    archivedAt: '2026-04-06T12:02:00.000Z',
    reason: 'дубликат',
    user: { id: 'user-petr', userName: 'Пётр' },
    quest: { id: 'quest-beta', title: 'Бета орбита' },
    archivedBy: { userName: 'admin' },
  },
  {
    id: 'archive-701',
    score: 5,
    completedAt: '2026-03-29T09:00:00.000Z',
    archivedAt: '2026-04-06T12:01:00.000Z',
    reason: 'архив по запросу',
    user: { id: 'user-lena', userName: 'Лена' },
    quest: { id: 'quest-epsilon', title: 'Эпсилон мост' },
    archivedBy: { userName: 'alice' },
  },
];

test.describe('archive browser flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
  });

  test('ADMIN filters, sorts, paginates archive entries, and opens linked entities', async ({
    page,
  }) => {
    const archiveRequests: GraphQlBody[] = [];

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
                questTitleContains?: string;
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
        const questTitleContains =
          args?.filter?.questTitleContains?.trim().toLowerCase() ?? '';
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
            questTitleContains &&
            !item.quest.title.toLowerCase().includes(questTitleContains)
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

        const items = sorted.slice(skip, skip + take);

        return {
          questResultArchivesPage: {
            __typename: 'QuestResultArchivePage',
            items: items.map((item) => ({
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
      User: (body) => {
        const userId = body.variables?.['id'] as string | undefined;
        const matched =
          archiveSeed.find((item) => item.user.id === userId)?.user ??
          archiveSeed[0].user;

        return {
          user: {
            __typename: 'User',
            id: matched.id,
            userName: matched.userName,
            email: `${matched.id}@quest.app`,
            role: 'USER',
            _count: {
              __typename: 'UserCount',
              results: 0,
              archivedResults: 2,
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
      Quest: (body) => {
        const questId = body.variables?.['id'] as string | undefined;
        const matched =
          archiveSeed.find((item) => item.quest.id === questId)?.quest ??
          archiveSeed[0].quest;

        return {
          quest: {
            __typename: 'Quest',
            id: matched.id,
            title: matched.title,
            description: `Описание для ${matched.title}.`,
            createdAt: '2026-03-20T09:00:00.000Z',
            isDraft: false,
            author: {
              __typename: 'User',
              id: adminSession.id,
              userName: adminSession.userName,
              email: adminSession.email,
            },
            _count: {
              __typename: 'QuestCountOutputType',
              questions: 3,
            },
          },
        };
      },
      QuestPassStatus: (body) => {
        const questId = body.variables?.['id'] as string | undefined;

        return {
          questPassStatus: {
            __typename: 'QuestPassStatusDto',
            questId: questId ?? archiveSeed[0].quest.id,
            canStart: false,
            status: 'ALREADY_COMPLETED',
            persistedOnComplete: true,
            existingResultId: null,
          },
        };
      },
      QuestCardResultsPage: () => ({
        questResultsPage: {
          __typename: 'QuestResultPage',
          items: [],
          totalCount: 0,
        },
      }),
    });

    await page.goto('/archive');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Архив результатов' })
    ).toBeVisible();
    await expect(page.locator('.qa-archive__item-card')).toHaveCount(5);
    await expect(page.getByText('1–5 из 7')).toBeVisible();

    await page.getByRole('button', { name: 'Следующая страница' }).click();
    await expect(page.locator('.qa-archive__item-card')).toHaveCount(2);
    await expect(page.getByText('6–7 из 7')).toBeVisible();
    await expect(page.getByText('Лена')).toBeVisible();

    await page
      .locator('.qa-archive__paginator .mat-mdc-paginator-touch-target')
      .click();
    await page.getByRole('option', { name: '10' }).click();
    await expect(page.locator('.qa-archive__item-card')).toHaveCount(7);
    await expect(page.getByText('1–7 из 7')).toBeVisible();

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page.getByRole('textbox', { name: 'Имя пользователя' }).fill('  Роман  ');
    await page.getByRole('textbox', { name: 'Архивировал' }).fill('alice');
    await page.getByRole('textbox', { name: 'Причина содержит' }).fill('дубликат');
    await page.getByRole('combobox', { name: 'Сортировка' }).selectOption({
      label: 'По баллам: меньше → больше',
    });
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.locator('.qa-archive__item-card')).toHaveCount(1);
    await expect(page.locator('.qa-archive__item-card').first()).toContainText(
      'Роман'
    );
    await expect(page.locator('.qa-archive__item-card').first()).toContainText(
      'Альфа маршрут'
    );
    await expect(page.getByText('Архивировал: alice')).toBeVisible();
    await expect(page.getByText('Причина: дубликат')).toBeVisible();

    const userLink = page
      .locator('.qa-archive__item-card .qa-archive__entity-link')
      .first();
    await userLink.click();

    await page.waitForURL('**/users/user-roman');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Роман' })
    ).toBeVisible();

    await page.goto('/archive');
    await expect(page.locator('.qa-archive__item-card')).toHaveCount(1);

    const questLink = page
      .locator('.qa-archive__item-card .qa-archive__entity-link')
      .nth(1);
    await questLink.click();

    await page.waitForURL('**/quests/quest-alpha');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Альфа маршрут' })
    ).toBeVisible();

    expect(archiveRequests[0]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'ArchivedAt', direction: 'desc' }],
    });
    expect(archiveRequests[1]?.variables?.['args']).toEqual({
      skip: 5,
      take: 5,
      orderBy: [{ field: 'ArchivedAt', direction: 'desc' }],
    });
    expect(archiveRequests[2]?.variables?.['args']).toEqual({
      skip: 0,
      take: 10,
      orderBy: [{ field: 'ArchivedAt', direction: 'desc' }],
    });
    expect(archiveRequests[3]?.variables?.['args']).toEqual({
      skip: 0,
      take: 10,
      orderBy: [{ field: 'Score', direction: 'asc' }],
      filter: {
        userNameContains: 'Роман',
        archivedByUserNameContains: 'alice',
        reasonContains: 'дубликат',
      },
    });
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

  test('ADMIN gets archive empty state and can reset filters back to the default list', async ({
    page,
  }) => {
    const archiveRequests: GraphQlBody[] = [];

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
              filter?: { reasonContains?: string };
              skip?: number;
              take?: number;
              orderBy?: Array<{
                field?: 'ArchivedAt';
                direction?: 'desc';
              }>;
            }
          | undefined;
        const reasonContains =
          args?.filter?.reasonContains?.trim().toLowerCase() ?? '';
        const filtered = archiveSeed.filter((item) =>
          reasonContains
            ? (item.reason?.toLowerCase() ?? '').includes(reasonContains)
            : true
        );

        return {
          questResultArchivesPage: {
            __typename: 'QuestResultArchivePage',
            items: filtered.slice(0, 5).map((item) => ({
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

    await expect(page.locator('.qa-archive__item-card')).toHaveCount(5);

    await page.getByRole('button', { name: 'Развернуть панель' }).click();
    await page
      .getByRole('textbox', { name: 'Причина содержит' })
      .fill('несуществующая причина');
    await page.getByRole('button', { name: 'Применить', exact: true }).click();

    await expect(page.getByText('Ничего не найдено')).toBeVisible();
    await expect(
      page.getByText('Попробуйте изменить фильтры или сбросить параметры отображения.')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Сбросить фильтры' }).click();

    await expect(page.locator('.qa-archive__item-card')).toHaveCount(5);
    await expect(page.getByText('1–5 из 7')).toBeVisible();

    expect(archiveRequests[0]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'ArchivedAt', direction: 'desc' }],
    });
    expect(archiveRequests[1]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'ArchivedAt', direction: 'desc' }],
      filter: {
        reasonContains: 'несуществующая причина',
      },
    });
    expect(archiveRequests[2]?.variables?.['args']).toEqual({
      skip: 0,
      take: 5,
      orderBy: [{ field: 'ArchivedAt', direction: 'desc' }],
    });
  });
});

async function seedAdminSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-admin-archive-browser-token');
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
