import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { of, Subject, throwError, type Observable } from 'rxjs';

import {
  QuestPassAvailabilityStatus,
  type QuestForPassQuery,
  type QuestPassMutation,
  type QuestPassStatusQuery
} from '@quest-app/web-data-access-gql';

import type {
  AnswersByQuestionId,
  LoadState,
  QuestForPassAnswer,
  QuestForPassDto,
  QuestForPassQuestion,
  QuestPassPayload,
  QuestPassStatusDto,
  SubmissionState
} from './quest-play.store';
import { QuestPlayStore } from './quest-play.store';

const AVAILABLE_STATUS = {
  __typename: 'QuestPassStatusDto',
  questId: 'quest-1',
  canStart: true,
  status: QuestPassAvailabilityStatus.Available,
  persistedOnComplete: true,
  existingResultId: null
} as QuestPassStatusDto;

const ALREADY_COMPLETED_STATUS = {
  __typename: 'QuestPassStatusDto',
  questId: 'quest-1',
  canStart: false,
  status: QuestPassAvailabilityStatus.AlreadyCompleted,
  persistedOnComplete: true,
  existingResultId: 'result-77'
} as QuestPassStatusDto;

const AVAILABLE_STATUS_QUERY: QuestPassStatusQuery = {
  __typename: 'Query',
  questPassStatus: AVAILABLE_STATUS
};

const ALREADY_COMPLETED_STATUS_QUERY: QuestPassStatusQuery = {
  __typename: 'Query',
  questPassStatus: ALREADY_COMPLETED_STATUS
};

const DRAFT_ADMIN_PREVIEW_STATUS = {
  __typename: 'QuestPassStatusDto',
  questId: 'quest-1',
  canStart: true,
  status: QuestPassAvailabilityStatus.DraftAdminPreview,
  persistedOnComplete: false,
  existingResultId: null
} as QuestPassStatusDto;

const DRAFT_ADMIN_PREVIEW_STATUS_QUERY: QuestPassStatusQuery = {
  __typename: 'Query',
  questPassStatus: DRAFT_ADMIN_PREVIEW_STATUS
};

const QUEST_FOR_PASS = {
  __typename: 'QuestForPassDto',
  id: 'quest-1',
  title: 'Лабиринт дракона',
  description: 'Тестовый квест',
  questions: [
    {
      __typename: 'QuestForPassQuestionDto',
      id: 'q-2',
      questId: 'quest-1',
      text: 'Вопрос 2',
      order: 2,
      multiCorrect: true,
      answers: [
        {
          __typename: 'QuestForPassAnswerDto',
          id: 'b-1',
          questionId: 'q-2',
          text: 'Ответ 2.1'
        },
        {
          __typename: 'QuestForPassAnswerDto',
          id: 'b-2',
          questionId: 'q-2',
          text: 'Ответ 2.2'
        }
      ]
    },
    {
      __typename: 'QuestForPassQuestionDto',
      id: 'q-1',
      questId: 'quest-1',
      text: 'Вопрос 1',
      order: 1,
      multiCorrect: false,
      answers: [
        {
          __typename: 'QuestForPassAnswerDto',
          id: 'a-1',
          questionId: 'q-1',
          text: 'Ответ 1.1'
        },
        {
          __typename: 'QuestForPassAnswerDto',
          id: 'a-2',
          questionId: 'q-1',
          text: 'Ответ 1.2'
        }
      ]
    }
  ]
} as QuestForPassDto;

const QUEST_FOR_PASS_QUERY: QuestForPassQuery = {
  __typename: 'Query',
  questForPass: QUEST_FOR_PASS
};

const PASS_PAYLOAD = {
  __typename: 'PassQuestPayload',
  questResultId: 'result-1',
  persisted: true,
  score: 2,
  total: 2
} as QuestPassPayload;

interface QuestPlayStoreUnderTest {
  questId(): string | null;
  quest(): QuestForPassDto | null;
  accessStatus(): QuestPassStatusDto | null;
  answersByQuestionId(): AnswersByQuestionId;
  confirmedQuestionIds(): string[];
  loadState(): LoadState;
  errorMessage(): string | null;
  submitState(): SubmissionState;
  submitErrorMessage(): string | null;
  result(): QuestPassPayload | null;
  isIdle(): boolean;
  isLoading(): boolean;
  isReady(): boolean;
  currentQuestion(): QuestForPassQuestion | null;
  visibleQuestions(): QuestForPassQuestion[];
  totalQuestions(): number;
  currentQuestionNumber(): number | null;
  canConfirmCurrentQuestion(): boolean;
  isReviewStep(): boolean;
  canSubmit(): boolean;
  isDraftAdminPreview(): boolean;
  hasSubmitError(): boolean;
  hasSubmissionResult(): boolean;
  isAlreadyCompleted(): boolean;
  isNotFound(): boolean;
  hasError(): boolean;
  existingResultId(): string | null;
  load(questId: string): Promise<void>;
  reload(): Promise<void>;
  reset(): void;
  selectSingleAnswer(questionId: string, answerId: string | null): void;
  toggleMultiAnswer(questionId: string, answerId: string): void;
  clearQuestionAnswers(questionId: string): void;
  confirmCurrentQuestion(): void;
  submit(): Promise<void>;
  getAnswerIds(questionId: string): string[];
  getQuestionAnswers(questionId: string): QuestForPassAnswer[];
  getSelectedAnswerTexts(questionId: string): string[];
  isAnswerSelected(questionId: string, answerId: string): boolean;
  isQuestionConfirmed(questionId: string): boolean;
  isQuestionActive(questionId: string): boolean;
}

function setupQuestPlayStore(options?: {
  queryResults?: Array<Observable<unknown>>;
  mutateResult$?: Observable<unknown>;
}) {
  TestBed.resetTestingModule();
  vi.restoreAllMocks();

  const apolloMock = {
    query: vi.fn(),
    mutate: vi.fn()
  };

  for (const result of options?.queryResults ?? []) {
    apolloMock.query.mockReturnValueOnce(result);
  }

  apolloMock.mutate.mockReturnValue(
    options?.mutateResult$ ??
      of({
        data: {
          questPass: PASS_PAYLOAD
        } satisfies QuestPassMutation
      })
  );

  TestBed.configureTestingModule({
    providers: [{ provide: Apollo, useValue: apolloMock }]
  });

  return {
    store: TestBed.inject(QuestPlayStore) as QuestPlayStoreUnderTest,
    apolloMock
  };
}

describe('QuestPlayStore', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('loads pass state, trims quest id and starts from the first ordered question', async () => {
    const { store, apolloMock } = setupQuestPlayStore({
      queryResults: [
        of({ data: AVAILABLE_STATUS_QUERY }),
        of({ data: QUEST_FOR_PASS_QUERY })
      ]
    });

    await store.load('  quest-1  ');

    expect(apolloMock.query).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        variables: { id: 'quest-1' },
        fetchPolicy: 'network-only'
      })
    );
    expect(apolloMock.query).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        variables: { id: 'quest-1' },
        fetchPolicy: 'network-only'
      })
    );
    expect(store.questId()).toBe('quest-1');
    expect(store.loadState()).toBe('ready');
    expect(store.errorMessage()).toBeNull();
    expect(store.quest()).toEqual(QUEST_FOR_PASS);
    expect(store.accessStatus()).toEqual(AVAILABLE_STATUS);
    expect(store.currentQuestion()?.id).toBe('q-1');
    expect(store.currentQuestionNumber()).toBe(1);
    expect(store.totalQuestions()).toBe(2);
    expect(store.visibleQuestions().map((question) => question.id)).toEqual(['q-1']);
    expect(store.answersByQuestionId()).toEqual({
      'q-1': [],
      'q-2': []
    });
    expect(store.getAnswerIds('q-1')).toEqual([]);
    expect(
      store
        .getQuestionAnswers('q-1')
        .map((answer) => answer.id)
        .sort()
    ).toEqual(['a-1', 'a-2']);
  });

  it('switches to already-completed state from access-status response without loading quest content', async () => {
    const { store, apolloMock } = setupQuestPlayStore({
      queryResults: [of({ data: ALREADY_COMPLETED_STATUS_QUERY })]
    });

    await store.load('quest-1');

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.questId()).toBe('quest-1');
    expect(store.loadState()).toBe('already-completed');
    expect(store.isAlreadyCompleted()).toBe(true);
    expect(store.existingResultId()).toBe('result-77');
    expect(store.quest()).toBeNull();
    expect(store.accessStatus()).toEqual(ALREADY_COMPLETED_STATUS);
  });

  it('maps blank quest ids into a local error state without hitting the network', async () => {
    const { store, apolloMock } = setupQuestPlayStore();

    await store.load('   ');

    expect(apolloMock.query).not.toHaveBeenCalled();
    expect(store.questId()).toBeNull();
    expect(store.loadState()).toBe('error');
    expect(store.errorMessage()).toBe('Не удалось открыть квест.');
  });

  it('maps unauthenticated load failures into a session-expired message', async () => {
    const { store } = setupQuestPlayStore({
      queryResults: [
        throwError(() => ({
          graphQLErrors: [{ extensions: { code: 'UNAUTHENTICATED' } }]
        }))
      ]
    });

    await store.load('quest-1');

    expect(store.questId()).toBe('quest-1');
    expect(store.loadState()).toBe('error');
    expect(store.errorMessage()).toBe('Сессия истекла. Войдите снова.');
  });

  it('maps not-found access-status failures into the not-found state', async () => {
    const { store } = setupQuestPlayStore({
      queryResults: [
        throwError(() => ({
          graphQLErrors: [{ extensions: { code: 'NOT_FOUND' } }]
        }))
      ]
    });

    await store.load('quest-1');

    expect(store.questId()).toBe('quest-1');
    expect(store.loadState()).toBe('not-found');
    expect(store.errorMessage()).toBeNull();
    expect(store.quest()).toBeNull();
  });

  it('requires every question to be confirmed before submit', async () => {
    const { store, apolloMock } = setupQuestPlayStore({
      queryResults: [
        of({ data: AVAILABLE_STATUS_QUERY }),
        of({ data: QUEST_FOR_PASS_QUERY })
      ]
    });

    await store.load('quest-1');

    store.selectSingleAnswer('q-1', 'a-1');

    expect(store.canConfirmCurrentQuestion()).toBe(true);

    store.confirmCurrentQuestion();
    await store.submit();

    expect(apolloMock.mutate).not.toHaveBeenCalled();
    expect(store.confirmedQuestionIds()).toEqual(['q-1']);
    expect(store.currentQuestion()?.id).toBe('q-2');
    expect(store.submitState()).toBe('error');
    expect(store.submitErrorMessage()).toBe(
      'Подтвердите ответы по всем вопросам перед отправкой.'
    );
  });

  it('requires selecting at least one answer before confirming the current question', async () => {
    const { store } = setupQuestPlayStore({
      queryResults: [
        of({ data: AVAILABLE_STATUS_QUERY }),
        of({ data: QUEST_FOR_PASS_QUERY })
      ]
    });

    await store.load('quest-1');
    store.confirmCurrentQuestion();

    expect(store.confirmedQuestionIds()).toEqual([]);
    expect(store.submitState()).toBe('error');
    expect(store.submitErrorMessage()).toBe(
      'Сначала выберите хотя бы один вариант ответа.'
    );
  });

  it('keeps submission blocked until the quest is ready', async () => {
    const { store, apolloMock } = setupQuestPlayStore();

    await store.submit();

    expect(apolloMock.mutate).not.toHaveBeenCalled();
    expect(store.submitState()).toBe('error');
    expect(store.submitErrorMessage()).toBe(
      'Подождите, пока квест полностью загрузится.'
    );
  });

  it('submits confirmed answers and preserves server answer order in payload', async () => {
    const { store, apolloMock } = setupQuestPlayStore({
      queryResults: [
        of({ data: AVAILABLE_STATUS_QUERY }),
        of({ data: QUEST_FOR_PASS_QUERY })
      ],
      mutateResult$: of({
        data: {
          questPass: PASS_PAYLOAD
        } satisfies QuestPassMutation
      })
    });

    await store.load('quest-1');

    store.selectSingleAnswer('q-1', 'a-1');
    store.confirmCurrentQuestion();
    store.toggleMultiAnswer('q-2', 'foreign-answer-id');
    store.toggleMultiAnswer('q-2', 'b-2');
    store.toggleMultiAnswer('q-2', 'b-1');
    store.confirmCurrentQuestion();

    expect(store.isReviewStep()).toBe(true);
    expect(store.canSubmit()).toBe(true);
    expect(store.getAnswerIds('q-2')).toEqual(['b-2', 'b-1']);

    await store.submit();

    expect(apolloMock.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          input: {
            questId: 'quest-1',
            answers: [
              { questionId: 'q-1', answerId: 'a-1' },
              { questionId: 'q-2', answerId: 'b-1' },
              { questionId: 'q-2', answerId: 'b-2' }
            ]
          }
        }
      })
    );
    expect(store.submitState()).toBe('submitted');
    expect(store.submitErrorMessage()).toBeNull();
    expect(store.result()).toEqual(PASS_PAYLOAD);
  });

  it('maps repeated-pass conflicts during submit into the already-completed state', async () => {
    const { store } = setupQuestPlayStore({
      queryResults: [
        of({ data: AVAILABLE_STATUS_QUERY }),
        of({ data: QUEST_FOR_PASS_QUERY })
      ],
      mutateResult$: throwError(() => ({
        graphQLErrors: [{ message: 'Quest already completed' }]
      }))
    });

    await store.load('quest-1');
    store.selectSingleAnswer('q-1', 'a-1');
    store.confirmCurrentQuestion();
    store.toggleMultiAnswer('q-2', 'b-1');
    store.confirmCurrentQuestion();

    await store.submit();

    expect(store.loadState()).toBe('already-completed');
    expect(store.isAlreadyCompleted()).toBe(true);
    expect(store.existingResultId()).toBeNull();
    expect(store.submitState()).toBe('idle');
    expect(store.result()).toBeNull();
  });

  it('maps unauthenticated submit failures into a session-expired message', async () => {
    const { store } = setupQuestPlayStore({
      queryResults: [
        of({ data: AVAILABLE_STATUS_QUERY }),
        of({ data: QUEST_FOR_PASS_QUERY })
      ],
      mutateResult$: throwError(() => ({
        networkError: { statusCode: 401 }
      }))
    });

    await store.load('quest-1');
    store.selectSingleAnswer('q-1', 'a-1');
    store.confirmCurrentQuestion();
    store.toggleMultiAnswer('q-2', 'b-1');
    store.confirmCurrentQuestion();

    await store.submit();

    expect(store.submitState()).toBe('error');
    expect(store.submitErrorMessage()).toBe('Сессия истекла. Войдите снова.');
    expect(store.result()).toBeNull();
  });

  it('exposes draft-admin-preview mode together with answer helper selectors', async () => {
    const { store } = setupQuestPlayStore({
      queryResults: [
        of({ data: DRAFT_ADMIN_PREVIEW_STATUS_QUERY }),
        of({ data: QUEST_FOR_PASS_QUERY })
      ]
    });

    await store.load('quest-1');

    expect(store.isDraftAdminPreview()).toBe(true);
    expect(store.isQuestionActive('q-1')).toBe(true);

    store.selectSingleAnswer('q-1', 'a-1');

    expect(store.isAnswerSelected('q-1', 'a-1')).toBe(true);
    expect(store.getSelectedAnswerTexts('q-1')).toEqual(['Ответ 1.1']);

    store.confirmCurrentQuestion();

    expect(store.isQuestionConfirmed('q-1')).toBe(true);
    expect(store.currentQuestion()?.id).toBe('q-2');

    store.toggleMultiAnswer('q-2', 'b-2');
    expect(store.getAnswerIds('q-2')).toEqual(['b-2']);

    store.clearQuestionAnswers('q-2');
    expect(store.getAnswerIds('q-2')).toEqual([]);
  });

  it('guards answer updates outside the active question and after a successful submit', async () => {
    const { store } = setupQuestPlayStore({
      queryResults: [
        of({ data: AVAILABLE_STATUS_QUERY }),
        of({ data: QUEST_FOR_PASS_QUERY })
      ]
    });

    await store.load('quest-1');

    store.toggleMultiAnswer('q-2', 'b-1');
    expect(store.getAnswerIds('q-2')).toEqual([]);

    store.selectSingleAnswer('q-1', ' a-1 ');
    expect(store.getAnswerIds('q-1')).toEqual(['a-1']);

    store.confirmCurrentQuestion();
    store.toggleMultiAnswer('q-2', 'b-1');
    store.toggleMultiAnswer('q-2', ' b-1 ');
    store.confirmCurrentQuestion();

    await store.submit();

    expect(store.hasSubmissionResult()).toBe(true);
    expect(store.currentQuestion()).toBeNull();
    expect(store.visibleQuestions().map((question) => question.id)).toEqual([
      'q-1',
      'q-2'
    ]);

    store.clearQuestionAnswers('q-2');
    store.selectSingleAnswer('q-2', null);

    expect(store.getAnswerIds('q-2')).toEqual(['b-1']);
  });

  it('reloads the current quest and resets back to the idle state', async () => {
    const { store, apolloMock } = setupQuestPlayStore({
      queryResults: [
        of({ data: AVAILABLE_STATUS_QUERY }),
        of({ data: QUEST_FOR_PASS_QUERY }),
        of({ data: AVAILABLE_STATUS_QUERY }),
        of({ data: QUEST_FOR_PASS_QUERY })
      ]
    });

    const firstLoad = store.load('quest-1');

    expect(store.isLoading()).toBe(true);

    await firstLoad;
    await store.reload();

    expect(apolloMock.query).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        variables: { id: 'quest-1' }
      })
    );
    expect(store.isReady()).toBe(true);

    store.reset();

    expect(store.questId()).toBeNull();
    expect(store.quest()).toBeNull();
    expect(store.result()).toBeNull();
    expect(store.isIdle()).toBe(true);
  });

  it('maps missing access status and missing quest payload to explicit load errors', async () => {
    const missingStatus = setupQuestPlayStore({
      queryResults: [
        of({
          data: {
            __typename: 'Query',
            questPassStatus: null
          }
        })
      ]
    });

    await missingStatus.store.load('quest-1');

    expect(missingStatus.store.loadState()).toBe('error');
    expect(missingStatus.store.errorMessage()).toBe(
      'Не удалось получить статус прохождения.'
    );
    expect(missingStatus.store.hasError()).toBe(true);

    const missingQuest = setupQuestPlayStore({
      queryResults: [
        of({ data: AVAILABLE_STATUS_QUERY }),
        of({
          data: {
            __typename: 'Query',
            questForPass: null
          }
        })
      ]
    });

    await missingQuest.store.load('quest-1');

    expect(missingQuest.store.loadState()).toBe('error');
    expect(missingQuest.store.errorMessage()).toBe(
      'Не удалось открыть квест для прохождения.'
    );
  });

  it('maps submit not-found and empty submit payload branches correctly', async () => {
    const notFoundOnSubmit = setupQuestPlayStore({
      queryResults: [
        of({ data: AVAILABLE_STATUS_QUERY }),
        of({ data: QUEST_FOR_PASS_QUERY })
      ],
      mutateResult$: throwError(() => ({
        graphQLErrors: [{ extensions: { code: 'NOT_FOUND' } }]
      }))
    });

    await notFoundOnSubmit.store.load('quest-1');
    notFoundOnSubmit.store.selectSingleAnswer('q-1', 'a-1');
    notFoundOnSubmit.store.confirmCurrentQuestion();
    notFoundOnSubmit.store.toggleMultiAnswer('q-2', 'b-1');
    notFoundOnSubmit.store.confirmCurrentQuestion();

    await notFoundOnSubmit.store.submit();

    expect(notFoundOnSubmit.store.loadState()).toBe('not-found');
    expect(notFoundOnSubmit.store.isNotFound()).toBe(true);
    expect(notFoundOnSubmit.store.submitState()).toBe('idle');

    const emptyPayloadOnSubmit = setupQuestPlayStore({
      queryResults: [
        of({ data: AVAILABLE_STATUS_QUERY }),
        of({ data: QUEST_FOR_PASS_QUERY })
      ],
      mutateResult$: of({
        data: {
          questPass: null
        }
      })
    });

    await emptyPayloadOnSubmit.store.load('quest-1');
    emptyPayloadOnSubmit.store.selectSingleAnswer('q-1', 'a-1');
    emptyPayloadOnSubmit.store.confirmCurrentQuestion();
    emptyPayloadOnSubmit.store.toggleMultiAnswer('q-2', 'b-1');
    emptyPayloadOnSubmit.store.confirmCurrentQuestion();

    await emptyPayloadOnSubmit.store.submit();

    expect(emptyPayloadOnSubmit.store.submitState()).toBe('error');
    expect(emptyPayloadOnSubmit.store.hasSubmitError()).toBe(true);
    expect(emptyPayloadOnSubmit.store.submitErrorMessage()).toBe(
      'Не удалось получить результат прохождения.'
    );
  });

  it('ignores stale load results when a newer quest request wins the race', async () => {
    const firstStatus$ = new Subject<unknown>();
    const { store } = setupQuestPlayStore({
      queryResults: [
        firstStatus$,
        of({ data: AVAILABLE_STATUS_QUERY }),
        of({ data: QUEST_FOR_PASS_QUERY })
      ]
    });

    const firstLoad = store.load('quest-old');
    const secondLoad = store.load('quest-1');

    await secondLoad;

    firstStatus$.next({ data: ALREADY_COMPLETED_STATUS_QUERY });
    firstStatus$.complete();
    await firstLoad;

    expect(store.questId()).toBe('quest-1');
    expect(store.loadState()).toBe('ready');
    expect(store.quest()).toEqual(QUEST_FOR_PASS);
  });
});
