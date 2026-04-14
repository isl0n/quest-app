import { expect, test, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => Record<string, unknown>
>;

const userSession = {
  id: 'user-completed-reentry-1',
  email: 'completed-user@quest.app',
  userName: 'returning-player',
  role: 'USER',
} as const;

const completedQuest = {
  id: 'quest-completed-901',
  title: 'Финальный коридор',
  description: 'Квест уже завершён и доступен только для просмотра результата.',
  createdAt: '2026-04-06T18:00:00.000Z',
  resultId: 'result-completed-901',
  score: 8,
} as const;

const otherQuest = {
  id: 'quest-other-902',
  title: 'Резервный маршрут',
  score: 5,
  completedAt: '2026-04-04T13:00:00.000Z',
} as const;

test.describe('completed quest re-entry flow', () => {
  test('USER opens a completed quest from profile, sees the latest result on the card, and gets the blocked play state', async ({
    page,
  }) => {
    const myResultsRequests: GraphQlBody[] = [];
    const questRequests: GraphQlBody[] = [];
    const passStatusRequests: GraphQlBody[] = [];

    await seedUserSession(page);

    await mockGraphQl(page, {
      Me: () => ({
        me: {
          __typename: 'User',
          ...userSession,
        },
      }),
      MyQuestTotalResults: (body) => {
        myResultsRequests.push(body);

        return {
          myQuestTotalResults: [
            {
              __typename: 'QuestResult',
              id: completedQuest.resultId,
              completedAt: '2026-04-05T13:00:00.000Z',
              score: completedQuest.score,
              questId: completedQuest.id,
              quest: {
                __typename: 'Quest',
                title: completedQuest.title,
              },
            },
            {
              __typename: 'QuestResult',
              id: 'result-other-902',
              completedAt: otherQuest.completedAt,
              score: otherQuest.score,
              questId: otherQuest.id,
              quest: {
                __typename: 'Quest',
                title: otherQuest.title,
              },
            },
          ],
        };
      },
      Quest: (body) => {
        questRequests.push(body);

        return {
          quest: {
            __typename: 'Quest',
            id: completedQuest.id,
            title: completedQuest.title,
            description: completedQuest.description,
            createdAt: completedQuest.createdAt,
            isDraft: false,
            author: {
              __typename: 'User',
              id: 'author-completed-1',
              userName: 'captain',
              email: 'captain@quest.app',
            },
            _count: {
              __typename: 'QuestCountOutputType',
              questions: 4,
            },
          },
        };
      },
      QuestPassStatus: (body) => {
        passStatusRequests.push(body);

        return {
          questPassStatus: {
            __typename: 'QuestPassStatusDto',
            questId:
              (body.variables?.['id'] as string | undefined) ??
              completedQuest.id,
            canStart: false,
            status: 'ALREADY_COMPLETED',
            persistedOnComplete: true,
            existingResultId: completedQuest.resultId,
          },
        };
      },
      QuestCardResultsPage: () => ({
        questResultsPage: {
          __typename: 'QuestResultPage',
          items: [
            {
              __typename: 'QuestResult',
              id: completedQuest.resultId,
              completedAt: '2026-04-05T13:00:00.000Z',
              score: completedQuest.score,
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
      }),
    });

    await page.goto('/profile');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Профиль' })
    ).toBeVisible();
    await expect(page.getByText(userSession.userName)).toBeVisible();
    await expect(page.locator('.qa-result-card')).toHaveCount(2);

    await page
      .locator('.qa-result-card')
      .filter({ hasText: completedQuest.title })
      .getByRole('link', { name: 'Открыть квест' })
      .click();

    await page.waitForURL(`**/quests/${completedQuest.id}`);
    await expect(
      page.getByRole('heading', { level: 1, name: completedQuest.title })
    ).toBeVisible();
    await expect(
      page.getByRole('heading', {
        level: 3,
        name: 'Ваш последний результат',
      })
    ).toBeVisible();
    await expect(page.locator('.qa-result-card')).toContainText(
      `Баллы: ${completedQuest.score}`
    );
    await expect(
      page.getByRole('button', { name: 'Уже пройден' })
    ).toBeDisabled();
    await expect(page.getByText('Квест уже завершён.')).toBeVisible();

    await page.goto(`/quests/${completedQuest.id}/play`);

    await expect(page.getByText('Квест уже пройден')).toBeVisible();
    await expect(page.getByText(completedQuest.resultId)).toBeVisible();
    await page.getByRole('link', { name: 'Перейти в профиль' }).click();

    await page.waitForURL('**/profile');
    await expect(
      page.locator('.qa-result-card').filter({ hasText: completedQuest.title })
    ).toBeVisible();

    expect(myResultsRequests[0]?.variables?.['args']).toEqual({ take: 10 });
    expect(questRequests[0]?.variables?.['id']).toBe(completedQuest.id);
    expect(passStatusRequests).toHaveLength(2);
    expect(passStatusRequests[0]?.variables?.['id']).toBe(completedQuest.id);
    expect(passStatusRequests[1]?.variables?.['id']).toBe(completedQuest.id);
  });
});

async function seedUserSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-completed-reentry-token');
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
