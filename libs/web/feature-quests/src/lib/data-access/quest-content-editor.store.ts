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
  AnswerAdminFieldsFragmentDoc,
  AnswerCreateDocument,
  AnswerDeleteDocument,
  AnswerUpdateDocument,
  AnswersDocument,
  QuestionAdminFieldsFragmentDoc,
  QuestionCreateDocument,
  QuestionDeleteDocument,
  QuestionOrderField,
  QuestionUpdateDocument,
  QuestionsDocument,
  SortOrder,
  type AnswerAdminFieldsFragment,
  type QuestionAdminFieldsFragment,
  useFragment
} from '@quest-app/web-data-access-gql';

import { toGraphQlErrorMessage } from '../util/apollo-error.utils';

export type QuestContentLoadState = 'idle' | 'loading' | 'ready' | 'error';

export type QuestContentEditorAnswersByQuestionId = Readonly<
  Record<string, readonly AnswerAdminFieldsFragment[]>
>;

export interface QuestContentEditorQuestionViewModel {
  question: QuestionAdminFieldsFragment;
  answers: readonly AnswerAdminFieldsFragment[];
  answerCount: number;
  correctAnswerCount: number;
  isExpanded: boolean;
}

export interface QuestContentEditorViewModel {
  questId: string;
  questions: readonly QuestContentEditorQuestionViewModel[];
  answersByQuestionId: QuestContentEditorAnswersByQuestionId;
  questionCount: number;
  answerCount: number;
}

export interface QuestContentEditorSnapshot {
  questions: QuestionAdminFieldsFragment[];
  answersByQuestionId: Record<string, AnswerAdminFieldsFragment[]>;
}

export interface QuestContentEditorStoreState {
  questId: string | null;
  questions: QuestionAdminFieldsFragment[];
  answersByQuestionId: Record<string, AnswerAdminFieldsFragment[]>;
  loadState: QuestContentLoadState;
  isRefreshing: boolean;
  errorMessage: string | null;
  expandedQuestionIds: string[];
}

export interface QuestContentEditorRefreshOptions {
  expandQuestionId?: string;
}

export interface CreateQuestionInput {
  questId: string;
  text: string;
  order: number;
}

export interface UpdateQuestionInput {
  id: string;
  text: string;
  order: number;
}

export interface CreateAnswerInput {
  questionId: string;
  text: string;
  isCorrect: boolean;
}

export interface UpdateAnswerInput {
  id: string;
  text: string;
  isCorrect: boolean;
}

const initialState: QuestContentEditorStoreState = {
  questId: null,
  questions: [],
  answersByQuestionId: {},
  loadState: 'idle',
  isRefreshing: false,
  errorMessage: null,
  expandedQuestionIds: []
};

const sortQuestions = (
  questions: readonly QuestionAdminFieldsFragment[]
): QuestionAdminFieldsFragment[] =>
  [...questions].sort((left, right) => {
    if (left.order !== right.order) {
      return left.order - right.order;
    }

    return left.id.localeCompare(right.id);
  });

const sortAnswers = (
  answers: readonly AnswerAdminFieldsFragment[]
): AnswerAdminFieldsFragment[] =>
  [...answers].sort((left, right) => {
    const textCompare = left.text.localeCompare(right.text, 'ru');

    if (textCompare !== 0) {
      return textCompare;
    }

    if (left.isCorrect !== right.isCorrect) {
      return Number(right.isCorrect) - Number(left.isCorrect);
    }

    return left.id.localeCompare(right.id);
  });

const normalizeAnswersByQuestionId = (
  questions: readonly QuestionAdminFieldsFragment[],
  answersByQuestionId: Record<string, readonly AnswerAdminFieldsFragment[]>
): Record<string, AnswerAdminFieldsFragment[]> =>
  Object.fromEntries(
    questions.map((question) => [
      question.id,
      sortAnswers(answersByQuestionId[question.id] ?? [])
    ])
  );

const normalizeExpandedQuestionIds = (
  questions: readonly QuestionAdminFieldsFragment[],
  expandedQuestionIds: readonly string[]
): string[] => {
  const availableQuestionIds = new Set(questions.map((question) => question.id));

  return expandedQuestionIds.filter((questionId) =>
    availableQuestionIds.has(questionId)
  );
};

const toAnswersByQuestionIdViewModel = (
  questions: readonly QuestContentEditorQuestionViewModel[]
): QuestContentEditorAnswersByQuestionId =>
  Object.fromEntries(questions.map((item) => [item.question.id, item.answers]));

const mapQuestionItems = (
  questions: readonly QuestionAdminFieldsFragment[],
  answersByQuestionId: Record<string, readonly AnswerAdminFieldsFragment[]>,
  expandedQuestionIds: readonly string[]
): QuestContentEditorQuestionViewModel[] => {
  const expandedQuestionIdsSet = new Set(expandedQuestionIds);

  return questions.map((question) => {
    const answers = answersByQuestionId[question.id] ?? [];

    return {
      question,
      answers,
      answerCount: answers.length,
      correctAnswerCount: answers.filter((answer) => answer.isCorrect).length,
      isExpanded: expandedQuestionIdsSet.has(question.id)
    };
  });
};

const insertQuestionWithLocalReorder = (
  questions: readonly QuestionAdminFieldsFragment[],
  insertedQuestion: QuestionAdminFieldsFragment
): QuestionAdminFieldsFragment[] =>
  sortQuestions([
    ...questions.map((question) =>
      question.order >= insertedQuestion.order
        ? { ...question, order: question.order + 1 }
        : question
    ),
    insertedQuestion
  ]);

const moveQuestionWithLocalReorder = (
  questions: readonly QuestionAdminFieldsFragment[],
  updatedQuestion: QuestionAdminFieldsFragment,
  previousOrder: number
): QuestionAdminFieldsFragment[] =>
  sortQuestions(
    questions.map((question) => {
      if (question.id === updatedQuestion.id) {
        return updatedQuestion;
      }

      if (updatedQuestion.order < previousOrder) {
        if (
          question.order >= updatedQuestion.order &&
          question.order < previousOrder
        ) {
          return { ...question, order: question.order + 1 };
        }

        return question;
      }

      if (
        updatedQuestion.order > previousOrder &&
        question.order > previousOrder &&
        question.order <= updatedQuestion.order
      ) {
        return { ...question, order: question.order - 1 };
      }

      return question;
    })
  );

const removeQuestionWithLocalCompaction = (
  questions: readonly QuestionAdminFieldsFragment[],
  questionId: string
): {
  questions: QuestionAdminFieldsFragment[];
  removedQuestionOrder: number | null;
} => {
  const removedQuestion = questions.find((question) => question.id === questionId);

  if (!removedQuestion) {
    return {
      questions: sortQuestions(questions),
      removedQuestionOrder: null
    };
  }

  return {
    questions: sortQuestions(
      questions
        .filter((question) => question.id !== questionId)
        .map((question) =>
          question.order > removedQuestion.order
            ? { ...question, order: question.order - 1 }
            : question
        )
    ),
    removedQuestionOrder: removedQuestion.order
  };
};

export const QuestContentEditorStore = signalStore(
  withState(initialState),
  withComputed((store) => ({
    isIdle: computed(() => store.loadState() === 'idle'),
    isLoading: computed(() => store.loadState() === 'loading'),
    isReady: computed(() => store.loadState() === 'ready'),
    hasError: computed(() => store.loadState() === 'error'),
    hasQuestions: computed(() => store.questions().length > 0),
    questionCount: computed(() => store.questions().length),
    answerCount: computed(() =>
      Object.values(store.answersByQuestionId()).reduce(
        (total, answers) => total + answers.length,
        0
      )
    ),
    questionItems: computed<QuestContentEditorQuestionViewModel[]>(() =>
      mapQuestionItems(
        store.questions(),
        store.answersByQuestionId(),
        store.expandedQuestionIds()
      )
    ),
    items: computed<QuestContentEditorQuestionViewModel[]>(() =>
      mapQuestionItems(
        store.questions(),
        store.answersByQuestionId(),
        store.expandedQuestionIds()
      )
    ),
    viewModel: computed<QuestContentEditorViewModel | null>(() => {
      const questId = store.questId();

      if (!questId || store.loadState() !== 'ready') {
        return null;
      }

      const questions = mapQuestionItems(
        store.questions(),
        store.answersByQuestionId(),
        store.expandedQuestionIds()
      );

      return {
        questId,
        questions,
        answersByQuestionId: toAnswersByQuestionIdViewModel(questions),
        questionCount: questions.length,
        answerCount: questions.reduce(
          (total, item) => total + item.answerCount,
          0
        )
      };
    })
  })),
  withMethods((store, apollo = inject(Apollo)) => {
    let requestToken = 0;

    const applyQuestionUpsert = (
      question: QuestionAdminFieldsFragment,
      options?: { expand?: boolean }
    ): void => {
      if (!store.questId() || question.questId !== store.questId()) {
        return;
      }

      const existingQuestion = store
        .questions()
        .find((item) => item.id === question.id);
      const questions = existingQuestion
        ? moveQuestionWithLocalReorder(
            store.questions(),
            question,
            existingQuestion.order
          )
        : insertQuestionWithLocalReorder(store.questions(), question);
      const expandedQuestionIds = new Set(
        normalizeExpandedQuestionIds(questions, store.expandedQuestionIds())
      );

      if (options?.expand) {
        expandedQuestionIds.add(question.id);
      }

      patchState(store, {
        questions,
        answersByQuestionId: normalizeAnswersByQuestionId(
          questions,
          store.answersByQuestionId()
        ),
        loadState: 'ready',
        isRefreshing: store.isRefreshing(),
        errorMessage: null,
        expandedQuestionIds: [...expandedQuestionIds]
      });
    };

    const applyQuestionRemove = (questionId: string): void => {
      const { questions, removedQuestionOrder } = removeQuestionWithLocalCompaction(
        store.questions(),
        questionId
      );

      if (removedQuestionOrder === null) {
        return;
      }

      const nextAnswersByQuestionId = { ...store.answersByQuestionId() };
      delete nextAnswersByQuestionId[questionId];

      patchState(store, {
        questions,
        answersByQuestionId: normalizeAnswersByQuestionId(
          questions,
          nextAnswersByQuestionId
        ),
        loadState: 'ready',
        isRefreshing: store.isRefreshing(),
        errorMessage: null,
        expandedQuestionIds: store
          .expandedQuestionIds()
          .filter((expandedQuestionId) => expandedQuestionId !== questionId)
      });
    };

    const applyAnswerUpsert = (answer: AnswerAdminFieldsFragment): void => {
      if (!store.questions().some((question) => question.id === answer.questionId)) {
        return;
      }

      const currentAnswers = store.answersByQuestionId()[answer.questionId] ?? [];
      const nextAnswersByQuestionId = {
        ...store.answersByQuestionId(),
        [answer.questionId]: sortAnswers([
          ...currentAnswers.filter((item) => item.id !== answer.id),
          answer
        ])
      };

      patchState(store, {
        answersByQuestionId: normalizeAnswersByQuestionId(
          store.questions(),
          nextAnswersByQuestionId
        ),
        loadState: 'ready',
        isRefreshing: store.isRefreshing(),
        errorMessage: null
      });
    };

    const applyAnswerRemove = (answerId: string, questionId: string): void => {
      if (!store.questions().some((question) => question.id === questionId)) {
        return;
      }

      const currentAnswers = store.answersByQuestionId()[questionId] ?? [];

      if (!currentAnswers.some((answer) => answer.id === answerId)) {
        return;
      }

      const nextAnswersByQuestionId = {
        ...store.answersByQuestionId(),
        [questionId]: sortAnswers(
          currentAnswers.filter((answer) => answer.id !== answerId)
        )
      };

      patchState(store, {
        answersByQuestionId: normalizeAnswersByQuestionId(
          store.questions(),
          nextAnswersByQuestionId
        ),
        loadState: 'ready',
        isRefreshing: store.isRefreshing(),
        errorMessage: null
      });
    };

    const loadAnswersByQuestionId = async (
      questionIds: string[],
      currentRequestToken: number
    ): Promise<Record<string, AnswerAdminFieldsFragment[]>> => {
      if (questionIds.length === 0) {
        return {};
      }

      const result = await firstValueFrom(
        apollo.query({
          query: AnswersDocument,
          variables: {
            args: {
              filter: {
                questionIdIn: questionIds
              }
            }
          },
          fetchPolicy: 'network-only'
        })
      );

      if (currentRequestToken !== requestToken) {
        return {};
      }

      const answers = useFragment(
        AnswerAdminFieldsFragmentDoc,
        result.data?.answers ?? []
      );
      const answersByQuestionId: Record<string, AnswerAdminFieldsFragment[]> = {};

      for (const answer of answers) {
        const currentAnswers = answersByQuestionId[answer.questionId] ?? [];
        answersByQuestionId[answer.questionId] = [...currentAnswers, answer];
      }

      return answersByQuestionId;
    };

    const fetchSnapshot = async (
      questId: string,
      currentRequestToken: number
    ): Promise<QuestContentEditorSnapshot | null> => {
      const questionsResult = await firstValueFrom(
        apollo.query({
          query: QuestionsDocument,
          variables: {
            args: {
              filter: {
                questId
              },
              orderBy: [
                {
                  field: QuestionOrderField.Order,
                  direction: SortOrder.Asc
                }
              ]
            }
          },
          fetchPolicy: 'network-only'
        })
      );

      if (currentRequestToken !== requestToken) {
        return null;
      }

      const questions = [
        ...useFragment(
          QuestionAdminFieldsFragmentDoc,
          questionsResult.data?.questions ?? []
        )
      ];
      const answersByQuestionId = await loadAnswersByQuestionId(
        questions.map((question) => question.id),
        currentRequestToken
      );

      if (currentRequestToken !== requestToken) {
        return null;
      }

      return {
        questions,
        answersByQuestionId
      };
    };

    const load = async (
      options?: {
        keepCurrentContent?: boolean;
        expandQuestionId?: string;
      }
    ): Promise<void> => {
      const questId = store.questId()?.trim();

      if (!questId) {
        patchState(store, initialState);
        return;
      }

      const currentRequestToken = ++requestToken;
      const keepCurrentContent =
        options?.keepCurrentContent === true && store.loadState() === 'ready';

      if (keepCurrentContent) {
        patchState(store, {
          isRefreshing: true,
          errorMessage: null
        });
      } else {
        patchState(store, {
          questions: [],
          answersByQuestionId: {},
          loadState: 'loading',
          isRefreshing: false,
          errorMessage: null,
          expandedQuestionIds: []
        });
      }

      try {
        const snapshot = await fetchSnapshot(questId, currentRequestToken);

        if (!snapshot || currentRequestToken !== requestToken) {
          return;
        }

        const normalizedQuestions = sortQuestions(snapshot.questions);
        const nextExpandedQuestionIds = normalizeExpandedQuestionIds(
          normalizedQuestions,
          keepCurrentContent
            ? options?.expandQuestionId
              ? [...store.expandedQuestionIds(), options.expandQuestionId]
              : store.expandedQuestionIds()
            : []
        );

        patchState(store, {
          questions: normalizedQuestions,
          answersByQuestionId: normalizeAnswersByQuestionId(
            normalizedQuestions,
            snapshot.answersByQuestionId
          ),
          loadState: 'ready',
          isRefreshing: false,
          errorMessage: null,
          expandedQuestionIds: nextExpandedQuestionIds
        });
      } catch (error) {
        if (currentRequestToken !== requestToken) {
          return;
        }

        if (keepCurrentContent) {
          patchState(store, {
            isRefreshing: false,
            errorMessage: null
          });
          throw error;
        }

        patchState(store, {
          questions: [],
          answersByQuestionId: {},
          loadState: 'error',
          isRefreshing: false,
          errorMessage: toGraphQlErrorMessage(
            error,
            'Не удалось загрузить вопросы и ответы квеста.'
          ),
          expandedQuestionIds: []
        });
      }
    };

    return {
      setQuestId(questId: string): void {
        const normalizedQuestId = questId.trim();

        if (!normalizedQuestId) {
          requestToken += 1;
          patchState(store, initialState);
          return;
        }

        if (store.questId() === normalizedQuestId) {
          return;
        }

        requestToken += 1;
        patchState(store, {
          questId: normalizedQuestId,
          questions: [],
          answersByQuestionId: {},
          loadState: 'idle',
          isRefreshing: false,
          errorMessage: null,
          expandedQuestionIds: []
        });
      },
      async load(): Promise<void> {
        await load();
      },
      async reload(): Promise<void> {
        await load();
      },
      async refresh(options?: QuestContentEditorRefreshOptions): Promise<void> {
        await load({
          keepCurrentContent: true,
          expandQuestionId: options?.expandQuestionId
        });
      },
      startLoading(): void {
        if (!store.questId()) {
          return;
        }

        patchState(store, {
          questions: [],
          answersByQuestionId: {},
          loadState: 'loading',
          isRefreshing: false,
          errorMessage: null,
          expandedQuestionIds: []
        });
      },
      setContent(snapshot: QuestContentEditorSnapshot): void {
        const questions = sortQuestions(snapshot.questions);
        const answersByQuestionId = normalizeAnswersByQuestionId(
          questions,
          snapshot.answersByQuestionId
        );

        patchState(store, {
          questions,
          answersByQuestionId,
          loadState: 'ready',
          isRefreshing: false,
          errorMessage: null,
          expandedQuestionIds: normalizeExpandedQuestionIds(
            questions,
            store.expandedQuestionIds()
          )
        });
      },
      setLoadError(message: string): void {
        if (!store.questId()) {
          return;
        }

        patchState(store, {
          questions: [],
          answersByQuestionId: {},
          loadState: 'error',
          isRefreshing: false,
          errorMessage: message,
          expandedQuestionIds: []
        });
      },
      upsertQuestion(
        question: QuestionAdminFieldsFragment,
        options?: { expand?: boolean }
      ): void {
        applyQuestionUpsert(question, options);
      },
      removeQuestion(questionId: string): void {
        applyQuestionRemove(questionId);
      },
      toggleQuestion(questionId: string): void {
        if (!store.questions().some((question) => question.id === questionId)) {
          return;
        }

        const expandedQuestionIds = new Set(store.expandedQuestionIds());

        if (expandedQuestionIds.has(questionId)) {
          expandedQuestionIds.delete(questionId);
        } else {
          expandedQuestionIds.add(questionId);
        }

        patchState(store, {
          expandedQuestionIds: [...expandedQuestionIds]
        });
      },
      collapseAll(): void {
        if (store.expandedQuestionIds().length === 0) {
          return;
        }

        patchState(store, {
          expandedQuestionIds: []
        });
      },
      async createQuestion(
        input: CreateQuestionInput
      ): Promise<QuestionAdminFieldsFragment> {
        const result = await firstValueFrom(
          apollo.mutate({
            mutation: QuestionCreateDocument,
            variables: {
              input
            }
          })
        );

        const createdQuestion = useFragment(
          QuestionAdminFieldsFragmentDoc,
          result.data?.questionCreate ?? null
        );

        if (!createdQuestion) {
          throw new Error('Не удалось получить созданный вопрос.');
        }

        applyQuestionUpsert(createdQuestion, { expand: true });

        return createdQuestion;
      },
      async createAnswer(
        input: CreateAnswerInput
      ): Promise<AnswerAdminFieldsFragment> {
        const result = await firstValueFrom(
          apollo.mutate({
            mutation: AnswerCreateDocument,
            variables: {
              input
            }
          })
        );

        const createdAnswer = useFragment(
          AnswerAdminFieldsFragmentDoc,
          result.data?.answerCreate ?? null
        );

        if (!createdAnswer) {
          throw new Error('Не удалось получить созданный ответ.');
        }

        applyAnswerUpsert(createdAnswer);

        return createdAnswer;
      },
      async updateAnswer(
        params: UpdateAnswerInput
      ): Promise<AnswerAdminFieldsFragment> {
        const result = await firstValueFrom(
          apollo.mutate({
            mutation: AnswerUpdateDocument,
            variables: {
              id: params.id,
              input: {
                text: params.text,
                isCorrect: params.isCorrect
              }
            }
          })
        );

        const updatedAnswer = useFragment(
          AnswerAdminFieldsFragmentDoc,
          result.data?.answerUpdate ?? null
        );

        if (!updatedAnswer) {
          throw new Error('Не удалось получить обновлённый ответ.');
        }

        applyAnswerUpsert(updatedAnswer);

        return updatedAnswer;
      },
      async deleteAnswer(
        answerId: string
      ): Promise<{ id: string; questionId: string }> {
        const result = await firstValueFrom(
          apollo.mutate({
            mutation: AnswerDeleteDocument,
            variables: {
              id: answerId
            }
          })
        );

        const deletedAnswer = result.data?.answerDelete;

        if (!deletedAnswer) {
          throw new Error('Не удалось подтвердить удаление ответа.');
        }

        applyAnswerRemove(deletedAnswer.id, deletedAnswer.questionId);

        return deletedAnswer;
      },
      async updateQuestion(
        params: UpdateQuestionInput
      ): Promise<QuestionAdminFieldsFragment> {
        const result = await firstValueFrom(
          apollo.mutate({
            mutation: QuestionUpdateDocument,
            variables: {
              id: params.id,
              input: {
                text: params.text,
                order: params.order
              }
            }
          })
        );

        const updatedQuestion = useFragment(
          QuestionAdminFieldsFragmentDoc,
          result.data?.questionUpdate ?? null
        );

        if (!updatedQuestion) {
          throw new Error('Не удалось получить обновлённый вопрос.');
        }

        applyQuestionUpsert(updatedQuestion, { expand: true });

        return updatedQuestion;
      },
      async deleteQuestion(questionId: string): Promise<void> {
        const result = await firstValueFrom(
          apollo.mutate({
            mutation: QuestionDeleteDocument,
            variables: {
              id: questionId
            }
          })
        );

        const deletedQuestion = result.data?.questionDelete;

        if (!deletedQuestion) {
          throw new Error('Не удалось подтвердить удаление вопроса.');
        }

        applyQuestionRemove(questionId);
      },
      reset(): void {
        requestToken += 1;
        patchState(store, initialState);
      }
    };
  })
);
