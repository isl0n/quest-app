import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => Record<string, unknown>
>;

const adminSession = {
  id: 'admin-1',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

test.describe('admin archive flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
  });

  test('ADMIN archives a result from the quest card and sees it on the archive page', async ({
    page,
  }) => {
    const archiveRequests: GraphQlBody[] = [];

    const quest = {
      id: 'quest-301',
      title: 'Архивный квест',
      description: 'Проверка архивирования с карточки квеста.',
      createdAt: '2026-03-29T18:00:00.000Z',
      isDraft: false,
      author: {
        id: adminSession.id,
        userName: adminSession.userName,
        email: adminSession.email,
      },
      _count: {
        questions: 1,
      },
    };

    let activeResults = [
      {
        id: 'result-301',
        completedAt: '2026-03-29T18:15:00.000Z',
        score: 8,
        user: {
          id: 'user-301',
          userName: 'player-archive',
          email: 'player-archive@quest.app',
        },
      },
    ];

    let archivedItems: Array<{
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
    }> = [];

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
          ...quest,
          author: {
            __typename: 'User',
            ...quest.author,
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
          items: activeResults.map((result) => ({
            __typename: 'QuestResult',
            ...result,
            user: {
              __typename: 'User',
              ...result.user,
            },
          })),
          totalCount: activeResults.length,
        },
      }),
      QuestResultArchiveCreate: (body) => {
        archiveRequests.push(body);

        const input = body.variables?.['input'] as
          | { questResultId?: string; reason?: string }
          | undefined;
        const archivedResult = activeResults.find(
          (result) => result.id === input?.questResultId,
        );

        if (archivedResult) {
          activeResults = activeResults.filter(
            (result) => result.id !== archivedResult.id,
          );
          archivedItems = [
            {
              id: `archive-${archivedResult.id}`,
              score: archivedResult.score,
              completedAt: archivedResult.completedAt,
              archivedAt: '2026-03-29T19:00:00.000Z',
              reason: input?.reason?.trim() || null,
              user: {
                id: archivedResult.user.id,
                userName: archivedResult.user.userName,
              },
              quest: {
                id: quest.id,
                title: quest.title,
              },
              archivedBy: {
                userName: adminSession.userName,
              },
            },
            ...archivedItems,
          ];
        }

        return {
          questResultArchiveCreate: {
            __typename: 'QuestResultArchive',
            id: archivedItems[0]?.id ?? 'archive-missing',
            archivedAt: archivedItems[0]?.archivedAt ?? '2026-03-29T19:00:00.000Z',
            reason: archivedItems[0]?.reason ?? null,
          },
        };
      },
      QuestResultArchives: () => ({
        questResultArchivesPage: {
          __typename: 'QuestResultArchivePage',
          items: archivedItems.map((item) => ({
            __typename: 'QuestResultArchive',
            ...item,
            user: {
              __typename: 'User',
              ...item.user,
            },
            quest: {
              __typename: 'Quest',
              ...item.quest,
            },
            archivedBy: item.archivedBy
              ? {
                  __typename: 'User',
                  ...item.archivedBy,
                }
              : null,
          })),
          totalCount: archivedItems.length,
        },
      }),
    });

    await page.goto(`/quests/${quest.id}`);

    await expect(
      page.getByRole('heading', { level: 1, name: quest.title }),
    ).toBeVisible();
    await expect(page.locator('.qa-result-card')).toHaveCount(1);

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
    await page.getByLabel('Комментарий').fill('  дубль результата  ');
    await page.getByRole('button', { name: 'Перенести в архив' }).click();

    await expect(
      page.getByText('По этому квесту пока нет завершённых прохождений.'),
    ).toBeVisible();

    await page.goto('/archive');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Архив результатов' }),
    ).toBeVisible();
    await expect(page.getByText('player-archive')).toBeVisible();
    await expect(page.getByText(quest.title)).toBeVisible();
    await expect(page.getByText('Архивировал: admin')).toBeVisible();
    await expect(page.getByText('Причина: дубль результата')).toBeVisible();

    expect(archiveRequests).toHaveLength(1);
    expect(archiveRequests[0]?.variables).toEqual({
      input: {
        questResultId: 'result-301',
        reason: 'дубль результата',
      },
    });
  });

  test('ADMIN archives a result from the user card and the user summary is refreshed', async ({
    page,
  }) => {
    const archiveRequests: GraphQlBody[] = [];

    const user = {
      id: 'user-401',
      userName: 'player-detail',
      email: 'player-detail@quest.app',
      role: 'USER',
      _count: {
        results: 1,
        archivedResults: 0,
        authoredQuests: 0,
      },
    };

    let userState = structuredClone(user);
    let activeResults = [
      {
        id: 'result-401',
        completedAt: '2026-03-29T17:30:00.000Z',
        score: 5,
        questId: 'quest-401',
        quest: {
          title: 'Пользовательский архивный квест',
        },
      },
    ];

    let archivedItems: Array<{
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
    }> = [];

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
          id: userState.id,
          userName: userState.userName,
          email: userState.email,
          role: userState.role,
          _count: {
            __typename: 'UserCount',
            results: userState._count.results,
            archivedResults: userState._count.archivedResults,
            authoredQuests: userState._count.authoredQuests,
          },
        },
      }),
      UserActiveResultsPage: () => ({
        questResultsPage: {
          __typename: 'QuestResultPage',
          items: activeResults.map((result) => ({
            __typename: 'QuestResult',
            id: result.id,
            completedAt: result.completedAt,
            score: result.score,
            questId: result.questId,
            quest: {
              __typename: 'Quest',
              title: result.quest.title,
            },
          })),
          totalCount: activeResults.length,
        },
      }),
      QuestResultArchiveCreate: (body) => {
        archiveRequests.push(body);

        const input = body.variables?.['input'] as
          | { questResultId?: string; reason?: string }
          | undefined;
        const archivedResult = activeResults.find(
          (result) => result.id === input?.questResultId,
        );

        if (archivedResult) {
          activeResults = activeResults.filter(
            (result) => result.id !== archivedResult.id,
          );
          userState = {
            ...userState,
            _count: {
              ...userState._count,
              results: 0,
              archivedResults: 1,
            },
          };
          archivedItems = [
            {
              id: `archive-${archivedResult.id}`,
              score: archivedResult.score,
              completedAt: archivedResult.completedAt,
              archivedAt: '2026-03-29T19:10:00.000Z',
              reason: null,
              user: {
                id: userState.id,
                userName: userState.userName,
              },
              quest: {
                id: archivedResult.questId,
                title: archivedResult.quest.title,
              },
              archivedBy: {
                userName: adminSession.userName,
              },
            },
            ...archivedItems,
          ];
        }

        return {
          questResultArchiveCreate: {
            __typename: 'QuestResultArchive',
            id: archivedItems[0]?.id ?? 'archive-missing',
            archivedAt: archivedItems[0]?.archivedAt ?? '2026-03-29T19:10:00.000Z',
            reason: archivedItems[0]?.reason ?? null,
          },
        };
      },
      QuestResultArchives: () => ({
        questResultArchivesPage: {
          __typename: 'QuestResultArchivePage',
          items: archivedItems.map((item) => ({
            __typename: 'QuestResultArchive',
            ...item,
            user: {
              __typename: 'User',
              ...item.user,
            },
            quest: {
              __typename: 'Quest',
              ...item.quest,
            },
            archivedBy: item.archivedBy
              ? {
                  __typename: 'User',
                  ...item.archivedBy,
                }
              : null,
          })),
          totalCount: archivedItems.length,
        },
      }),
    });

    await page.goto(`/users/${userState.id}`);

    await expect(
      page.getByRole('heading', { level: 1, name: userState.userName }),
    ).toBeVisible();
    await expect(page.getByText('Пользовательский архивный квест')).toBeVisible();

    const currentResultsStat = page
      .locator('.qa-user-card__stat')
      .filter({ hasText: 'Текущие результаты' });
    const archivedResultsStat = page
      .locator('.qa-user-card__stat')
      .filter({ hasText: 'В архиве' });

    await expect(currentResultsStat).toContainText('1');
    await expect(archivedResultsStat).toContainText('0');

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
    await page.getByRole('button', { name: 'Перенести в архив' }).click();

    await expect(
      page.getByText('У этого пользователя пока нет текущих завершённых прохождений.'),
    ).toBeVisible();
    await expect(currentResultsStat).toContainText('0');
    await expect(archivedResultsStat).toContainText('1');

    await page.goto('/archive');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Архив результатов' }),
    ).toBeVisible();
    await expect(page.getByText(userState.userName)).toBeVisible();
    await expect(page.getByText('Пользовательский архивный квест')).toBeVisible();
    await expect(page.getByText('Архивировал: admin')).toBeVisible();
    await expect(page.getByText('Причина: Причина не указана')).toBeVisible();

    expect(archiveRequests).toHaveLength(1);
    expect(archiveRequests[0]?.variables).toEqual({
      input: {
        questResultId: 'result-401',
      },
    });
  });
});

async function seedAdminSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-admin-token');
    localStorage.setItem('qa.me', JSON.stringify(session));
  }, adminSession);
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

    const data = handlers[operationName](body);

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data }),
    });
  });
}
