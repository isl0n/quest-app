import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState
} from '@ngrx/signals';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';

import {
  QuestForPassDocument,
  QuestPassAvailabilityStatus,
  QuestPassDocument,
  QuestPassStatusDocument,
  type QuestForPassQuery,
  type QuestPassMutation,
  type QuestPassStatusQuery
} from '@quest-app/web-data-access-gql';

import {
  isNotFoundGraphQlError,
  isQuestAlreadyCompletedGraphQlError,
  isUnauthenticatedGraphQlError,
  toGraphQlErrorMessage
} from '../util/apollo-error.utils';

export type LoadState =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'already-completed'
  | 'not-found'
  | 'error';
export type SubmissionState = 'idle' | 'submitting' | 'submitted' | 'error';

export type QuestForPassDto = QuestForPassQuery['questForPass'];
export type QuestForPassQuestion = QuestForPassDto['questions'][number];
export type QuestForPassAnswer = QuestForPassQuestion['answers'][number];
export type QuestPassPayload = QuestPassMutation['questPass'];
export type QuestPassStatusDto = QuestPassStatusQuery['questPassStatus'];

export type AnswersByQuestionId = Record<string, string[]>;
export type AnswerOrderByQuestionId = Record<string, string[]>;

export interface QuestPlayStoreState {
  questId: string | null;
  quest: QuestForPassDto | null;
  accessStatus: QuestPassStatusDto | null;
  answersByQuestionId: AnswersByQuestionId;
  answerOrderByQuestionId: AnswerOrderByQuestionId;
  confirmedQuestionIds: string[];
  loadState: LoadState;
  errorMessage: string | null;
  submitState: SubmissionState;
  submitErrorMessage: string | null;
  result: QuestPassPayload | null;
}

const initialState: QuestPlayStoreState = {
  questId: null,
  quest: null,
  accessStatus: null,
  answersByQuestionId: {},
  answerOrderByQuestionId: {},
  confirmedQuestionIds: [],
  loadState: 'idle',
  errorMessage: null,
  submitState: 'idle',
  submitErrorMessage: null,
  result: null
};

function createEmptyAnswersState(
  questions: ReadonlyArray<QuestForPassQuestion>
): AnswersByQuestionId {
  return Object.fromEntries(questions.map((question) => [question.id, []]));
}

function shuffleArray<T>(items: ReadonlyArray<T>): T[] {
  const result = [...items];

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }

  return result;
}

function createAnswerOrderState(
  questions: ReadonlyArray<QuestForPassQuestion>
): AnswerOrderByQuestionId {
  return Object.fromEntries(
    questions.map((question) => [
      question.id,
      shuffleArray(question.answers.map((answer) => answer.id))
    ])
  );
}

function sortQuestions(
  questions: ReadonlyArray<QuestForPassQuestion>
): QuestForPassQuestion[] {
  return [...questions].sort((left, right) => {
    if (left.order !== right.order) {
      return left.order - right.order;
    }

    return left.id.localeCompare(right.id);
  });
}

function buildPassAnswers(
  questions: ReadonlyArray<QuestForPassQuestion>,
  answersByQuestionId: AnswersByQuestionId
): Array<{ questionId: string; answerId: string }> {
  return questions.flatMap((question) => {
    const selectedAnswerIds = new Set(answersByQuestionId[question.id] ?? []);

    return question.answers
      .filter((answer) => selectedAnswerIds.has(answer.id))
      .map((answer) => ({
        questionId: question.id,
        answerId: answer.id
      }));
  });
}

function createAlreadyCompletedStatus(
  questId: string,
  existingResultId: string | null
): QuestPassStatusDto {
  return {
    __typename: 'QuestPassStatusDto',
    questId,
    canStart: false,
    status: QuestPassAvailabilityStatus.AlreadyCompleted,
    persistedOnComplete: true,
    existingResultId
  };
}

export const QuestPlayStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => {
    const isIdle = computed(() => store.loadState() === 'idle');
    const isLoading = computed(() => store.loadState() === 'loading');
    const isReady = computed(() => store.loadState() === 'ready');
    const isAlreadyCompleted = computed(
      () => store.loadState() === 'already-completed'
    );
    const isNotFound = computed(() => store.loadState() === 'not-found');
    const hasError = computed(() => store.loadState() === 'error');

    const isSubmitting = computed(() => store.submitState() === 'submitting');
    const hasSubmitError = computed(() => store.submitState() === 'error');
    const hasSubmissionResult = computed(() => store.submitState() === 'submitted');

    const orderedQuestions = computed(() =>
      sortQuestions(store.quest()?.questions ?? [])
    );

    const totalQuestions = computed(() => orderedQuestions().length);

    const confirmedQuestionsCount = computed(
      () => store.confirmedQuestionIds().length
    );

    const currentQuestion = computed(() => {
      if (!isReady() || hasSubmissionResult()) {
        return null;
      }

      return orderedQuestions()[confirmedQuestionsCount()] ?? null;
    });

    const currentQuestionNumber = computed(() => {
      const question = currentQuestion();

      return question ? confirmedQuestionsCount() + 1 : null;
    });

    const isReviewStep = computed(
      () => totalQuestions() > 0 && confirmedQuestionsCount() === totalQuestions()
    );

    const visibleQuestions = computed(() => {
      if (hasSubmissionResult() || isReviewStep()) {
        return orderedQuestions();
      }

      return orderedQuestions().slice(0, confirmedQuestionsCount() + 1);
    });

    const canConfirmCurrentQuestion = computed(() => {
      const question = currentQuestion();

      if (!question || isSubmitting() || hasSubmissionResult()) {
        return false;
      }

      return (store.answersByQuestionId()[question.id] ?? []).length > 0;
    });

    const isComplete = computed(() => isReviewStep());

    const canSubmit = computed(
      () => isComplete() && !isSubmitting() && !hasSubmissionResult()
    );

    const isDraftAdminPreview = computed(
      () =>
        store.accessStatus()?.status ===
        QuestPassAvailabilityStatus.DraftAdminPreview
    );

    const existingResultId = computed(
      () => store.accessStatus()?.existingResultId ?? null
    );

    return {
      isIdle,
      isLoading,
      isReady,
      isAlreadyCompleted,
      isNotFound,
      hasError,
      isSubmitting,
      hasSubmitError,
      hasSubmissionResult,
      orderedQuestions,
      visibleQuestions,
      totalQuestions,
      confirmedQuestionsCount,
      currentQuestion,
      currentQuestionNumber,
      canConfirmCurrentQuestion,
      isReviewStep,
      isComplete,
      canSubmit,
      isDraftAdminPreview,
      existingResultId
    };
  }),
  withMethods((store, apollo = inject(Apollo)) => {
    let requestToken = 0;

    const resetSubmissionState = (): Pick<
      QuestPlayStoreState,
      'submitState' | 'submitErrorMessage' | 'result'
    > => ({
      submitState: 'idle',
      submitErrorMessage: null,
      result: null
    });

    const markAsNotFound = (questId: string | null): void => {
      patchState(store, {
        questId,
        quest: null,
        accessStatus: null,
        answersByQuestionId: {},
        answerOrderByQuestionId: {},
        confirmedQuestionIds: [],
        loadState: 'not-found',
        errorMessage: null,
        ...resetSubmissionState()
      });
    };

    const markAsAlreadyCompleted = (
      questId: string,
      existingResultId: string | null
    ): void => {
      patchState(store, {
        questId,
        quest: null,
        accessStatus: createAlreadyCompletedStatus(questId, existingResultId),
        answersByQuestionId: {},
        answerOrderByQuestionId: {},
        confirmedQuestionIds: [],
        loadState: 'already-completed',
        errorMessage: null,
        ...resetSubmissionState()
      });
    };

    const getQuestionById = (questionId: string): QuestForPassQuestion | null =>
      store.orderedQuestions().find((candidate) => candidate.id === questionId) ??
      null;

    const getOrderedAnswersForQuestion = (
      questionId: string
    ): QuestForPassAnswer[] => {
      const question = getQuestionById(questionId);

      if (!question) {
        return [];
      }

      const answerOrder = store.answerOrderByQuestionId()[questionId] ?? [];
      const answerById = new Map(
        question.answers.map((answer) => [answer.id, answer])
      );

      const orderedAnswers = answerOrder
        .map((answerId) => answerById.get(answerId) ?? null)
        .filter((answer): answer is QuestForPassAnswer => answer !== null);

      const missingAnswers = question.answers.filter(
        (answer) => !answerOrder.includes(answer.id)
      );

      return [...orderedAnswers, ...missingAnswers];
    };

    const load = async (questId: string): Promise<void> => {
      const normalizedQuestId = questId.trim();

      if (!normalizedQuestId) {
        requestToken += 1;
        patchState(store, {
          questId: null,
          quest: null,
          accessStatus: null,
          answersByQuestionId: {},
          answerOrderByQuestionId: {},
          confirmedQuestionIds: [],
          loadState: 'error',
          errorMessage: 'Не удалось открыть квест.',
          ...resetSubmissionState()
        });
        return;
      }

      const currentRequestToken = ++requestToken;

      patchState(store, {
        questId: normalizedQuestId,
        quest: null,
        accessStatus: null,
        answersByQuestionId: {},
        answerOrderByQuestionId: {},
        confirmedQuestionIds: [],
        loadState: 'loading',
        errorMessage: null,
        ...resetSubmissionState()
      });

      try {
        const accessResult = await firstValueFrom(
          apollo.query({
            query: QuestPassStatusDocument,
            variables: {
              id: normalizedQuestId
            },
            fetchPolicy: 'network-only'
          })
        );

        if (currentRequestToken !== requestToken) {
          return;
        }

        const accessStatus = accessResult.data?.questPassStatus;

        if (!accessStatus) {
          throw new Error('Не удалось получить статус прохождения.');
        }

        if (!accessStatus.canStart) {
          markAsAlreadyCompleted(
            normalizedQuestId,
            accessStatus.existingResultId ?? null
          );
          return;
        }

        const result = await firstValueFrom(
          apollo.query({
            query: QuestForPassDocument,
            variables: {
              id: normalizedQuestId
            },
            fetchPolicy: 'network-only'
          })
        );

        if (currentRequestToken !== requestToken) {
          return;
        }

        const quest = result.data?.questForPass;

        if (!quest) {
          throw new Error('Не удалось открыть квест для прохождения.');
        }

        patchState(store, {
          questId: normalizedQuestId,
          quest,
          accessStatus,
          answersByQuestionId: createEmptyAnswersState(quest.questions),
          answerOrderByQuestionId: createAnswerOrderState(quest.questions),
          confirmedQuestionIds: [],
          loadState: 'ready',
          errorMessage: null,
          ...resetSubmissionState()
        });
      } catch (error) {
        if (currentRequestToken !== requestToken) {
          return;
        }

        if (isNotFoundGraphQlError(error)) {
          markAsNotFound(normalizedQuestId);
          return;
        }

        patchState(store, {
          questId: normalizedQuestId,
          quest: null,
          accessStatus: null,
          answersByQuestionId: {},
          answerOrderByQuestionId: {},
          confirmedQuestionIds: [],
          loadState: 'error',
          errorMessage: isUnauthenticatedGraphQlError(error)
            ? 'Сессия истекла. Войдите снова.'
            : toGraphQlErrorMessage(
                error,
                'Не удалось открыть квест для прохождения.'
              ),
          ...resetSubmissionState()
        });
      }
    };

    const updateAnswers = (
      questionId: string,
      updater: (currentAnswerIds: string[]) => string[]
    ): void => {
      if (store.submitState() === 'submitting' || store.result()) {
        return;
      }

      const currentQuestion = store.currentQuestion();

      if (!currentQuestion || currentQuestion.id !== questionId) {
        return;
      }

      const currentAnswerIds = store.answersByQuestionId()[questionId] ?? [];
      const nextAnswerIds = updater(currentAnswerIds)
        .map((answerId) => answerId.trim())
        .filter((answerId) => answerId.length > 0)
        .filter((answerId, index, array) => array.indexOf(answerId) === index)
        .filter((answerId) =>
          currentQuestion.answers.some((answer) => answer.id === answerId)
        );

      patchState(store, {
        answersByQuestionId: {
          ...store.answersByQuestionId(),
          [questionId]: nextAnswerIds
        },
        submitState: 'idle',
        submitErrorMessage: null,
        result: null
      });
    };

    return {
      load,
      async reload(): Promise<void> {
        const questId = store.questId();

        if (!questId) {
          return;
        }

        await load(questId);
      },
      reset(): void {
        requestToken += 1;
        patchState(store, initialState);
      },
      getAnswerIds(questionId: string): string[] {
        return store.answersByQuestionId()[questionId] ?? [];
      },
      getQuestionAnswers(questionId: string): QuestForPassAnswer[] {
        return getOrderedAnswersForQuestion(questionId);
      },
      getSelectedAnswerTexts(questionId: string): string[] {
        const selectedAnswerIds = new Set(store.answersByQuestionId()[questionId] ?? []);

        return getOrderedAnswersForQuestion(questionId)
          .filter((answer) => selectedAnswerIds.has(answer.id))
          .map((answer) => answer.text);
      },
      isAnswerSelected(questionId: string, answerId: string): boolean {
        return (store.answersByQuestionId()[questionId] ?? []).includes(answerId);
      },
      isQuestionConfirmed(questionId: string): boolean {
        return store.confirmedQuestionIds().includes(questionId);
      },
      isQuestionActive(questionId: string): boolean {
        return store.currentQuestion()?.id === questionId;
      },
      selectSingleAnswer(questionId: string, answerId: string | null): void {
        updateAnswers(questionId, () => (answerId ? [answerId] : []));
      },
      toggleMultiAnswer(questionId: string, answerId: string): void {
        updateAnswers(questionId, (currentAnswerIds) =>
          currentAnswerIds.includes(answerId)
            ? currentAnswerIds.filter(
                (currentAnswerId) => currentAnswerId !== answerId
              )
            : [...currentAnswerIds, answerId]
        );
      },
      clearQuestionAnswers(questionId: string): void {
        updateAnswers(questionId, () => []);
      },
      confirmCurrentQuestion(): void {
        const question = store.currentQuestion();

        if (!question || store.submitState() === 'submitting' || store.result()) {
          return;
        }

        const selectedAnswerIds = store.answersByQuestionId()[question.id] ?? [];

        if (selectedAnswerIds.length === 0) {
          patchState(store, {
            submitState: 'error',
            submitErrorMessage: 'Сначала выберите хотя бы один вариант ответа.',
            result: null
          });
          return;
        }

        if (store.confirmedQuestionIds().includes(question.id)) {
          return;
        }

        patchState(store, {
          confirmedQuestionIds: [...store.confirmedQuestionIds(), question.id],
          submitState: 'idle',
          submitErrorMessage: null,
          result: null
        });
      },
      async submit(): Promise<void> {
        const quest = store.quest();

        if (!quest || store.loadState() !== 'ready') {
          patchState(store, {
            submitState: 'error',
            submitErrorMessage:
              'Подождите, пока квест полностью загрузится.',
            result: null
          });
          return;
        }

        if (store.submitState() === 'submitting' || store.result()) {
          return;
        }

        if (!store.isComplete()) {
          patchState(store, {
            submitState: 'error',
            submitErrorMessage:
              'Подтвердите ответы по всем вопросам перед отправкой.',
            result: null
          });
          return;
        }

        const currentRequestToken = requestToken;

        patchState(store, {
          submitState: 'submitting',
          submitErrorMessage: null,
          result: null
        });

        try {
          const result = await firstValueFrom(
            apollo.mutate({
              mutation: QuestPassDocument,
              variables: {
                input: {
                  questId: quest.id,
                  answers: buildPassAnswers(
                    store.orderedQuestions(),
                    store.answersByQuestionId()
                  )
                }
              }
            })
          );

          if (currentRequestToken !== requestToken) {
            return;
          }

          const payload = result.data?.questPass;

          if (!payload) {
            throw new Error('Не удалось получить результат прохождения.');
          }

          patchState(store, {
            submitState: 'submitted',
            submitErrorMessage: null,
            result: payload
          });
        } catch (error) {
          if (currentRequestToken !== requestToken) {
            return;
          }

          if (isNotFoundGraphQlError(error)) {
            markAsNotFound(store.questId());
            return;
          }

          if (isQuestAlreadyCompletedGraphQlError(error)) {
            markAsAlreadyCompleted(
              quest.id,
              store.accessStatus()?.existingResultId ?? null
            );
            return;
          }

          patchState(store, {
            submitState: 'error',
            submitErrorMessage: isUnauthenticatedGraphQlError(error)
              ? 'Сессия истекла. Войдите снова.'
              : toGraphQlErrorMessage(error, 'Не удалось отправить ответы.'),
            result: null
          });
        }
      }
    };
  })
);
