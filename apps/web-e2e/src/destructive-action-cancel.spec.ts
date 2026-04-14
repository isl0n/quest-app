import { expect, test, type Locator, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => Record<string, unknown>
>;

const adminSession = {
  id: 'admin-cancel-safety',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

test.describe('destructive action cancel flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
  });

  test('ADMIN cancels quest delete and result archive on the quest card without triggering mutations', async ({
    page,
  }) => {
    const questDeleteRequests: GraphQlBody[] = [];
    const archiveRequests: GraphQlBody[] = [];

    const quest = {
      id: 'quest-cancel-card-1',
      title: 'Квест с отменой действий',
      description: 'Проверка безопасной отмены destructive действий на карточке квеста.',
      createdAt: '2026-04-08T09:00:00.000Z',
      isDraft: false,
      author: {
        id: adminSession.id,
        userName: adminSession.userName,
        email: adminSession.email,
      },
      _count: {
        questions: 2,
      },
    };

    const activeResult = {
      id: 'result-cancel-card-1',
      completedAt: '2026-04-08T09:10:00.000Z',
      score: 7,
      user: {
        id: 'user-cancel-card-1',
        userName: 'Роман',
        email: 'roman@quest.app',
      },
    };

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
          items: [
            {
              __typename: 'QuestResult',
              id: activeResult.id,
              completedAt: activeResult.completedAt,
              score: activeResult.score,
              user: {
                __typename: 'User',
                id: activeResult.user.id,
                userName: activeResult.user.userName,
                email: activeResult.user.email,
              },
            },
          ],
          totalCount: 1,
        },
      }),
      QuestDelete: (body) => {
        questDeleteRequests.push(body);

        return {
          questDelete: {
            __typename: 'QuestDeletePayload',
            id: quest.id,
          },
        };
      },
      QuestResultArchiveCreate: (body) => {
        archiveRequests.push(body);

        return {
          questResultArchiveCreate: {
            __typename: 'QuestResultArchive',
            id: 'archive-cancel-card-1',
            archivedAt: '2026-04-08T09:20:00.000Z',
            reason: null,
          },
        };
      },
    });

    await page.goto(`/quests/${quest.id}`);

    await expect(page.getByRole('heading', { level: 1, name: quest.title })).toBeVisible();
    await expect(page.locator('.qa-result-card')).toHaveCount(1);

    await page.getByRole('button', { name: 'Удалить квест' }).click();
    const questDeleteDialog = page.getByRole('heading', {
      level: 2,
      name: 'Удалить квест?',
    });
    await expect(questDeleteDialog).toBeVisible();
    await page
      .locator('.qa-quest-delete-dialog__actions')
      .getByRole('button', { name: 'Отмена' })
      .click();
    await expect(questDeleteDialog).toBeHidden();

    await expect(page).toHaveURL(new RegExp(`/quests/${quest.id}$`));
    await expect(page.getByRole('heading', { level: 1, name: quest.title })).toBeVisible();
    expect(questDeleteRequests).toHaveLength(0);

    const resultCard = page.locator('.qa-result-card').first();
    await resultCard.getByRole('button', { name: 'Архивировать результат' }).click();
    const archiveDialog = page.getByRole('heading', {
      level: 2,
      name: 'Перенести результат в архив?',
    });
    await expect(archiveDialog).toBeVisible();
    await page
      .locator('.qa-result-archive-dialog__actions')
      .getByRole('button', { name: 'Отмена' })
      .click();
    await expect(archiveDialog).toBeHidden();

    await expect(page.locator('.qa-result-card')).toHaveCount(1);
    await expect(page.getByText(activeResult.user.userName)).toBeVisible();
    expect(archiveRequests).toHaveLength(0);
  });

  test('ADMIN cancels reset password and result archive on the user card without triggering mutations', async ({
    page,
  }) => {
    const resetPasswordRequests: GraphQlBody[] = [];
    const archiveRequests: GraphQlBody[] = [];

    const user = {
      id: 'user-cancel-card-2',
      userName: 'Космо игрок',
      email: 'player@quest.app',
      role: 'USER',
      _count: {
        results: 1,
        archivedResults: 0,
        authoredQuests: 0,
      },
    };

    const activeResult = {
      id: 'result-cancel-card-2',
      completedAt: '2026-04-08T10:10:00.000Z',
      score: 5,
      questId: 'quest-cancel-card-2',
      quest: {
        title: 'Маршрут с отменой архивации',
      },
    };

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
          id: user.id,
          userName: user.userName,
          email: user.email,
          role: user.role,
          _count: {
            __typename: 'UserCount',
            results: user._count.results,
            archivedResults: user._count.archivedResults,
            authoredQuests: user._count.authoredQuests,
          },
        },
      }),
      UserActiveResultsPage: () => ({
        questResultsPage: {
          __typename: 'QuestResultPage',
          items: [
            {
              __typename: 'QuestResult',
              id: activeResult.id,
              completedAt: activeResult.completedAt,
              score: activeResult.score,
              questId: activeResult.questId,
              quest: {
                __typename: 'Quest',
                title: activeResult.quest.title,
              },
            },
          ],
          totalCount: 1,
        },
      }),
      AdminResetPassword: (body) => {
        resetPasswordRequests.push(body);

        return {
          adminResetPassword: true,
        };
      },
      QuestResultArchiveCreate: (body) => {
        archiveRequests.push(body);

        return {
          questResultArchiveCreate: {
            __typename: 'QuestResultArchive',
            id: 'archive-cancel-card-2',
            archivedAt: '2026-04-08T10:20:00.000Z',
            reason: null,
          },
        };
      },
    });

    await page.goto(`/users/${user.id}`);

    await expect(page.getByRole('heading', { level: 1, name: user.userName })).toBeVisible();
    await expect(page.locator('.qa-result-card')).toHaveCount(1);

    await page.getByRole('button', { name: 'Сменить пароль' }).click();
    const resetDialog = page.getByRole('heading', {
      level: 2,
      name: 'Смена пароля',
    });
    await expect(resetDialog).toBeVisible();
    await page.getByLabel('Новый пароль').fill('временный-пароль');
    await page.getByRole('button', { name: 'Отмена' }).click();
    await expect(resetDialog).toBeHidden();

    await expect(page).toHaveURL(new RegExp(`/users/${user.id}$`));
    await expect(page.getByText(user.email)).toBeVisible();
    expect(resetPasswordRequests).toHaveLength(0);

    const resultCard = page.locator('.qa-result-card').first();
    await resultCard.getByRole('button', { name: 'Архивировать результат' }).click();
    const archiveDialog = page.getByRole('heading', {
      level: 2,
      name: 'Перенести результат в архив?',
    });
    await expect(archiveDialog).toBeVisible();
    await page
      .locator('.qa-result-archive-dialog__actions')
      .getByRole('button', { name: 'Отмена' })
      .click();
    await expect(archiveDialog).toBeHidden();

    await expect(page.locator('.qa-result-card')).toHaveCount(1);
    await expect(page.getByText(activeResult.quest.title)).toBeVisible();
    expect(archiveRequests).toHaveLength(0);
  });

  test('ADMIN cancels answer and question deletion inside the content editor without triggering mutations', async ({
    page,
  }) => {
    const answerDeleteRequests: GraphQlBody[] = [];
    const questionDeleteRequests: GraphQlBody[] = [];

    const quest = {
      id: 'quest-cancel-editor-1',
      title: 'Редактор безопасной отмены',
      description: 'Проверка отмены удаления вопроса и ответа в inline-редакторе.',
      createdAt: '2026-04-08T11:00:00.000Z',
      isDraft: true,
      author: {
        id: adminSession.id,
        userName: adminSession.userName,
        email: adminSession.email,
      },
    };

    const question = {
      id: 'question-cancel-editor-1',
      questId: quest.id,
      order: 1,
      text: 'Соберите безопасный маршрут',
    };

    const answer = {
      id: 'answer-cancel-editor-1',
      questionId: question.id,
      text: 'Маршрут подтверждён',
      isCorrect: true,
    };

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
            questions: 1,
          },
        },
      }),
      Questions: () => ({
        questions: [
          {
            __typename: 'Question',
            id: question.id,
            questId: question.questId,
            order: question.order,
            text: question.text,
          },
        ],
      }),
      Answers: () => ({
        answers: [
          {
            __typename: 'Answer',
            id: answer.id,
            questionId: answer.questionId,
            text: answer.text,
            isCorrect: answer.isCorrect,
          },
        ],
      }),
      AnswerDelete: (body) => {
        answerDeleteRequests.push(body);

        return {
          answerDelete: {
            __typename: 'AnswerDeletePayload',
            id: answer.id,
            questionId: question.id,
          },
        };
      },
      QuestionDelete: (body) => {
        questionDeleteRequests.push(body);

        return {
          questionDelete: {
            __typename: 'QuestionDeletePayload',
            id: question.id,
            questId: quest.id,
          },
        };
      },
    });

    await page.goto(`/quests/${quest.id}/edit`);

    await expect(
      page.getByRole('heading', { level: 1, name: 'Редактирование квеста' })
    ).toBeVisible();

    const questionRow = questionRowByText(page, question.text);
    await expect(questionRow.getByText(question.text, { exact: true })).toBeVisible();
    await questionRow.getByRole('button', { name: 'Раскрыть' }).click();
    await expect(questionRow.getByText(answer.text)).toBeVisible();

    await questionRow.getByRole('button', { name: 'Удалить ответ' }).click();
    const answerDeleteDialog = page.getByRole('heading', {
      level: 2,
      name: 'Удалить ответ?',
    });
    await expect(answerDeleteDialog).toBeVisible();
    await page
      .locator('.qa-answer-delete-dialog__actions')
      .getByRole('button', { name: 'Отмена' })
      .click();
    await expect(answerDeleteDialog).toBeHidden();

    await expect(questionRow.getByText(answer.text)).toBeVisible();
    expect(answerDeleteRequests).toHaveLength(0);

    await questionRow.getByRole('button', { name: 'Удалить вопрос' }).click();
    const questionDeleteDialog = page.getByRole('heading', {
      level: 2,
      name: 'Удалить вопрос?',
    });
    await expect(questionDeleteDialog).toBeVisible();
    await page
      .locator('.qa-question-delete-dialog__actions')
      .getByRole('button', { name: 'Отмена' })
      .click();
    await expect(questionDeleteDialog).toBeHidden();

    await expect(questionRow.getByText(question.text, { exact: true })).toBeVisible();
    await expect(questionRow.getByText(answer.text)).toBeVisible();
    expect(questionDeleteRequests).toHaveLength(0);
  });
});

function questionRowByText(page: Page, questionText: string): Locator {
  return page.locator('.qa-quest-edit__question-row').filter({ hasText: questionText });
}

async function seedAdminSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-admin-cancel-safety-token');
    localStorage.setItem('qa.me', JSON.stringify(session));
  }, adminSession);
}

async function mockGraphQl(page: Page, handlers: GraphQlHandlers): Promise<void> {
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
