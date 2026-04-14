import { expect, test, type Locator, type Page } from '@playwright/test';

type GraphQlBody = {
  operationName?: string;
  variables?: Record<string, unknown>;
};

type GraphQlHandlers = Record<
  string,
  (body: GraphQlBody) => Record<string, unknown>
>;

type QuestionState = {
  id: string;
  questId: string;
  order: number;
  text: string;
};

type AnswerState = {
  id: string;
  questionId: string;
  text: string;
  isCorrect: boolean;
};

const adminSession = {
  id: 'admin-content-editor',
  email: 'admin@quest.app',
  userName: 'admin',
  role: 'ADMIN',
} as const;

test.describe('admin quest content editor flow', () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
  });

  test('ADMIN manages questions and answers inline on the quest edit page', async ({
    page,
  }) => {
    const questionCreateRequests: GraphQlBody[] = [];
    const questionUpdateRequests: GraphQlBody[] = [];
    const questionDeleteRequests: GraphQlBody[] = [];
    const answerCreateRequests: GraphQlBody[] = [];
    const answerUpdateRequests: GraphQlBody[] = [];
    const answerDeleteRequests: GraphQlBody[] = [];

    const questState = {
      id: 'quest-editor-901',
      title: 'Редактор экспедиции',
      description: 'Квест для browser flow вокруг inline-редактора.',
      createdAt: '2026-04-05T09:00:00.000Z',
      isDraft: true,
      author: {
        id: adminSession.id,
        userName: adminSession.userName,
        email: adminSession.email,
      },
    };

    let questionSequence = 1;
    let answerSequence = 1;
    let questions: QuestionState[] = [];
    let answers: AnswerState[] = [];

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
          id: questState.id,
          title: questState.title,
          description: questState.description,
          createdAt: questState.createdAt,
          isDraft: questState.isDraft,
          author: {
            __typename: 'User',
            id: questState.author.id,
            userName: questState.author.userName,
            email: questState.author.email,
          },
          _count: {
            __typename: 'QuestCountOutputType',
            questions: questions.length,
          },
        },
      }),
      Questions: (body) => {
        const args = body.variables?.['args'] as
          | {
              filter?: { questId?: string };
            }
          | undefined;
        const questId = args?.filter?.questId ?? questState.id;

        return {
          questions: questions
            .filter((question) => question.questId === questId)
            .sort((left, right) => left.order - right.order)
            .map((question) => ({
              __typename: 'Question',
              id: question.id,
              questId: question.questId,
              order: question.order,
              text: question.text,
            })),
        };
      },
      Answers: (body) => {
        const args = body.variables?.['args'] as
          | {
              filter?: { questionIdIn?: string[] };
            }
          | undefined;
        const questionIds = args?.filter?.questionIdIn ?? questions.map((item) => item.id);

        return {
          answers: answers
            .filter((answer) => questionIds.includes(answer.questionId))
            .map((answer) => ({
              __typename: 'Answer',
              id: answer.id,
              questionId: answer.questionId,
              text: answer.text,
              isCorrect: answer.isCorrect,
            })),
        };
      },
      QuestionCreate: (body) => {
        questionCreateRequests.push(body);

        const input = body.variables?.['input'] as
          | { questId?: string; text?: string; order?: number }
          | undefined;
        const createdQuestion: QuestionState = {
          id: `question-editor-${questionSequence++}`,
          questId: input?.questId ?? questState.id,
          text: input?.text ?? 'Новый вопрос',
          order: input?.order ?? questions.length + 1,
        };

        questions = [
          ...questions.map((question) =>
            question.order >= createdQuestion.order
              ? { ...question, order: question.order + 1 }
              : question
          ),
          createdQuestion,
        ].sort((left, right) => left.order - right.order);

        return {
          questionCreate: {
            __typename: 'Question',
            id: createdQuestion.id,
            questId: createdQuestion.questId,
            order: createdQuestion.order,
            text: createdQuestion.text,
          },
        };
      },
      QuestionUpdate: (body) => {
        questionUpdateRequests.push(body);

        const id = body.variables?.['id'] as string | undefined;
        const input = body.variables?.['input'] as
          | { text?: string; order?: number }
          | undefined;
        const currentQuestion = questions.find((question) => question.id === id);

        if (!currentQuestion) {
          throw new Error(`Unknown question id: ${id ?? 'missing'}`);
        }

        const nextOrder = input?.order ?? currentQuestion.order;
        const updatedQuestion: QuestionState = {
          ...currentQuestion,
          text: input?.text ?? currentQuestion.text,
          order: nextOrder,
        };

        questions = questions
          .filter((question) => question.id !== currentQuestion.id)
          .map((question) => {
            if (nextOrder < currentQuestion.order) {
              if (
                question.order >= nextOrder &&
                question.order < currentQuestion.order
              ) {
                return { ...question, order: question.order + 1 };
              }

              return question;
            }

            if (
              nextOrder > currentQuestion.order &&
              question.order > currentQuestion.order &&
              question.order <= nextOrder
            ) {
              return { ...question, order: question.order - 1 };
            }

            return question;
          })
          .concat(updatedQuestion)
          .sort((left, right) => left.order - right.order);

        return {
          questionUpdate: {
            __typename: 'Question',
            id: updatedQuestion.id,
            questId: updatedQuestion.questId,
            order: updatedQuestion.order,
            text: updatedQuestion.text,
          },
        };
      },
      QuestionDelete: (body) => {
        questionDeleteRequests.push(body);

        const id = body.variables?.['id'] as string | undefined;
        const removedQuestion = questions.find((question) => question.id === id);

        if (!removedQuestion) {
          throw new Error(`Unknown question id: ${id ?? 'missing'}`);
        }

        questions = questions
          .filter((question) => question.id !== removedQuestion.id)
          .map((question) =>
            question.order > removedQuestion.order
              ? { ...question, order: question.order - 1 }
              : question
          )
          .sort((left, right) => left.order - right.order);
        answers = answers.filter(
          (answer) => answer.questionId !== removedQuestion.id
        );

        return {
          questionDelete: {
            __typename: 'QuestionDeletePayload',
            id: removedQuestion.id,
            questId: removedQuestion.questId,
          },
        };
      },
      AnswerCreate: (body) => {
        answerCreateRequests.push(body);

        const input = body.variables?.['input'] as
          | { questionId?: string; text?: string; isCorrect?: boolean }
          | undefined;
        const createdAnswer: AnswerState = {
          id: `answer-editor-${answerSequence++}`,
          questionId: input?.questionId ?? questions[0]?.id ?? 'unknown-question',
          text: input?.text ?? 'Новый ответ',
          isCorrect: input?.isCorrect ?? false,
        };

        answers = [...answers, createdAnswer];

        return {
          answerCreate: {
            __typename: 'Answer',
            id: createdAnswer.id,
            questionId: createdAnswer.questionId,
            text: createdAnswer.text,
            isCorrect: createdAnswer.isCorrect,
          },
        };
      },
      AnswerUpdate: (body) => {
        answerUpdateRequests.push(body);

        const id = body.variables?.['id'] as string | undefined;
        const input = body.variables?.['input'] as
          | { text?: string; isCorrect?: boolean }
          | undefined;
        const currentAnswer = answers.find((answer) => answer.id === id);

        if (!currentAnswer) {
          throw new Error(`Unknown answer id: ${id ?? 'missing'}`);
        }

        const updatedAnswer: AnswerState = {
          ...currentAnswer,
          text: input?.text ?? currentAnswer.text,
          isCorrect: input?.isCorrect ?? currentAnswer.isCorrect,
        };

        answers = answers.map((answer) =>
          answer.id === updatedAnswer.id ? updatedAnswer : answer
        );

        return {
          answerUpdate: {
            __typename: 'Answer',
            id: updatedAnswer.id,
            questionId: updatedAnswer.questionId,
            text: updatedAnswer.text,
            isCorrect: updatedAnswer.isCorrect,
          },
        };
      },
      AnswerDelete: (body) => {
        answerDeleteRequests.push(body);

        const id = body.variables?.['id'] as string | undefined;
        const removedAnswer = answers.find((answer) => answer.id === id);

        if (!removedAnswer) {
          throw new Error(`Unknown answer id: ${id ?? 'missing'}`);
        }

        answers = answers.filter((answer) => answer.id !== removedAnswer.id);

        return {
          answerDelete: {
            __typename: 'AnswerDeletePayload',
            id: removedAnswer.id,
            questionId: removedAnswer.questionId,
          },
        };
      },
    });

    await page.goto(`/quests/${questState.id}/edit`);

    await expect(
      page.getByRole('heading', { level: 1, name: 'Редактирование квеста' })
    ).toBeVisible();
    await expect(page.getByText('Вопросов пока нет')).toBeVisible();
    await expect(
      page.getByText('В квесте пока нет ни одного вопроса.')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Создать первый вопрос' }).click();
    await page
      .getByLabel('Текст вопроса')
      .fill('  Соберите финальный маршрут  ');
    await page.getByLabel('Порядок').fill('1');
    await page.getByRole('button', { name: 'Создать вопрос' }).click();

    const questionRow = questionRowByText(page, 'Соберите финальный маршрут');
    await expect(page.getByText('Вопрос добавлен.')).toBeVisible();
    await expect(
      questionRow.getByText('Соберите финальный маршрут', { exact: true })
    ).toBeVisible();
    await expect(page.getByText('Вопрос #1 пока без ответов.')).toBeVisible();
    await questionRow.getByRole('button', { name: 'Добавить ответ' }).click();

    await questionRow
      .getByLabel('Текст ответа')
      .fill('  Маршрут готов  ');
    await questionRow.getByRole('checkbox', { name: 'Отметить ответ как правильный' }).check();
    await questionRow.getByRole('button', { name: 'Создать ответ' }).click();

    await expect(page.getByText('Ответ добавлен.')).toBeVisible();
    await expect(questionRow.getByText('Маршрут готов')).toBeVisible();
    await expect(
      questionRow.locator('.qa-quest-edit__answer-state')
    ).toContainText('Правильный');
    await expect(
      page.getByText('Базовые проверки содержания пройдены')
    ).toBeVisible();

    await questionRow.getByRole('button', { name: 'Изменить ответ' }).click();
    const answerEditForm = questionRow.locator('.qa-quest-edit__answer-edit-form');
    await answerEditForm
      .getByLabel('Текст ответа')
      .fill('  Маршрут подтверждён  ');
    await answerEditForm.getByRole('button', { name: 'Сохранить ответ' }).click();

    await expect(page.getByText('Ответ сохранён.')).toBeVisible();
    await expect(questionRow.getByText('Маршрут подтверждён')).toBeVisible();
    await expect(
      questionRow.locator('.qa-quest-edit__question-details')
    ).toBeVisible();

    await clickActionButton(
      questionRow.getByRole('button', { name: 'Изменить вопрос' })
    );
    const questionEditForm = questionRow.locator('.qa-quest-edit__question-edit-form');
    await expect(questionEditForm).toBeVisible();
    await questionEditForm
      .getByLabel('Текст вопроса')
      .fill('  Соберите финальный маршрут ещё раз  ');
    const saveQuestionButton = questionEditForm.getByRole('button', {
      name: 'Сохранить вопрос',
    });
    await expect(saveQuestionButton).toBeEnabled();
    await questionEditForm.evaluate((form) =>
      (form as HTMLFormElement).requestSubmit()
    );

    const updatedQuestionRow = questionRowByText(
      page,
      'Соберите финальный маршрут ещё раз'
    );
    await expect(questionEditForm).toHaveCount(0);
    await expect(
      updatedQuestionRow.getByText('Соберите финальный маршрут ещё раз', {
        exact: true,
      })
    ).toBeVisible();
    await expect(
      updatedQuestionRow.locator('.qa-quest-edit__question-details')
    ).toBeVisible();

    await clickActionButton(
      updatedQuestionRow.getByRole('button', { name: 'Удалить ответ' })
    );
    await expect(
      page.getByRole('heading', { level: 2, name: 'Удалить ответ?' })
    ).toBeVisible();
    await clickActionButton(
      page
        .locator('.qa-answer-delete-dialog__actions')
        .getByRole('button', { name: 'Удалить ответ' })
    );

    await expect(
      page.getByText('Ответ удалён. Количество правильных ответов обновлено.')
    ).toBeVisible();
    await expect(
      updatedQuestionRow.getByText('У этого вопроса пока нет ответов.')
    ).toBeVisible();
    await expect(
      page.getByText('Вопрос #1 пока без ответов.')
    ).toBeVisible();

    await clickActionButton(
      updatedQuestionRow.getByRole('button', { name: 'Удалить вопрос' })
    );
    await expect(
      page.getByRole('heading', { level: 2, name: 'Удалить вопрос?' })
    ).toBeVisible();
    await clickActionButton(
      page
        .locator('.qa-question-delete-dialog__actions')
        .getByRole('button', { name: 'Удалить вопрос' })
    );

    await expect(page.getByText('Вопрос удалён.')).toBeVisible();
    await expect(page.getByText('Вопросов пока нет')).toBeVisible();
    await expect(
      page.getByText('В квесте пока нет ни одного вопроса.')
    ).toBeVisible();

    expect(questionCreateRequests).toHaveLength(1);
    expect(questionCreateRequests[0]?.variables).toEqual({
      input: {
        questId: questState.id,
        text: 'Соберите финальный маршрут',
        order: 1,
      },
    });

    expect(answerCreateRequests).toHaveLength(1);
    expect(answerCreateRequests[0]?.variables).toEqual({
      input: {
        questionId: 'question-editor-1',
        text: 'Маршрут готов',
        isCorrect: true,
      },
    });

    expect(answerUpdateRequests).toHaveLength(1);
    expect(answerUpdateRequests[0]?.variables).toEqual({
      id: 'answer-editor-1',
      input: {
        text: 'Маршрут подтверждён',
        isCorrect: true,
      },
    });

    expect(questionUpdateRequests).toHaveLength(1);
    expect(questionUpdateRequests[0]?.variables).toEqual({
      id: 'question-editor-1',
      input: {
        text: 'Соберите финальный маршрут ещё раз',
        order: 1,
      },
    });

    expect(answerDeleteRequests).toHaveLength(1);
    expect(answerDeleteRequests[0]?.variables).toEqual({
      id: 'answer-editor-1',
    });

    expect(questionDeleteRequests).toHaveLength(1);
    expect(questionDeleteRequests[0]?.variables).toEqual({
      id: 'question-editor-1',
    });
  });
});

function questionRowByText(page: Page, questionText: string): Locator {
  return page
    .locator('.qa-quest-edit__question-row')
    .filter({ hasText: questionText });
}

async function clickActionButton(button: Locator): Promise<void> {
  await expect(button).toBeVisible();
  await expect(button).toBeEnabled();
  await button.evaluate((element) =>
    (element as HTMLButtonElement | null)?.click()
  );
}

async function seedAdminSession(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    localStorage.setItem('qa.token', 'e2e-admin-content-editor-token');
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
