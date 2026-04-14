import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { ReplaySubject, of, throwError, type Observable } from 'rxjs';

import {
  AnswerAdminFieldsFragmentDoc,
  QuestionAdminFieldsFragmentDoc,
  QuestionOrderField,
  SortOrder,
  makeFragmentData,
  type AnswerAdminFieldsFragment,
  type AnswersQuery,
  type QuestionAdminFieldsFragment,
  type QuestionsQuery
} from '@quest-app/web-data-access-gql';

import type {
  QuestContentEditorQuestionViewModel,
  QuestContentEditorSnapshot,
  QuestContentEditorViewModel,
  QuestContentLoadState
} from './quest-content-editor.store';
import { QuestContentEditorStore } from './quest-content-editor.store';

function createQuestion(
  overrides: Partial<QuestionAdminFieldsFragment> & Pick<QuestionAdminFieldsFragment, 'id'>
): QuestionAdminFieldsFragment {
  return {
    __typename: 'Question',
    questId: 'quest-1',
    order: 1,
    text: 'Question',
    ...overrides
  };
}

function createAnswer(
  overrides: Partial<AnswerAdminFieldsFragment> & Pick<AnswerAdminFieldsFragment, 'id' | 'questionId'>
): AnswerAdminFieldsFragment {
  return {
    __typename: 'Answer',
    text: 'Answer',
    isCorrect: false,
    ...overrides
  };
}

function createSnapshot(): QuestContentEditorSnapshot {
  return {
    questions: [
      createQuestion({ id: 'q-1', order: 1, text: 'Question 1' }),
      createQuestion({ id: 'q-2', order: 2, text: 'Question 2' })
    ],
    answersByQuestionId: {
      'q-1': [
        createAnswer({
          id: 'a-2',
          questionId: 'q-1',
          text: 'Zulu',
          isCorrect: false
        }),
        createAnswer({
          id: 'a-1',
          questionId: 'q-1',
          text: 'Alpha',
          isCorrect: true
        })
      ],
      'q-2': [
        createAnswer({
          id: 'b-1',
          questionId: 'q-2',
          text: 'Beta',
          isCorrect: true
        })
      ]
    }
  };
}

function createQuestionsQuery(
  questions: QuestionAdminFieldsFragment[]
): QuestionsQuery {
  return {
    __typename: 'Query',
    questions: questions.map((question) =>
      makeFragmentData(question, QuestionAdminFieldsFragmentDoc)
    )
  };
}

function createAnswersQuery(answers: AnswerAdminFieldsFragment[]): AnswersQuery {
  return {
    __typename: 'Query',
    answers: answers.map((answer) =>
      makeFragmentData(answer, AnswerAdminFieldsFragmentDoc)
    )
  };
}

interface QuestContentEditorStoreUnderTest {
  questId(): string | null;
  questions(): QuestionAdminFieldsFragment[];
  answersByQuestionId(): Record<string, AnswerAdminFieldsFragment[]>;
  loadState(): QuestContentLoadState;
  isIdle(): boolean;
  isLoading(): boolean;
  hasError(): boolean;
  hasQuestions(): boolean;
  isRefreshing(): boolean;
  errorMessage(): string | null;
  expandedQuestionIds(): string[];
  questionCount(): number;
  answerCount(): number;
  questionItems(): QuestContentEditorQuestionViewModel[];
  viewModel(): QuestContentEditorViewModel | null;
  setQuestId(questId: string): void;
  load(): Promise<void>;
  reload(): Promise<void>;
  refresh(options?: { expandQuestionId?: string }): Promise<void>;
  startLoading(): void;
  setLoadError(message: string): void;
  setContent(snapshot: QuestContentEditorSnapshot): void;
  toggleQuestion(questionId: string): void;
  collapseAll(): void;
  upsertQuestion(
    question: QuestionAdminFieldsFragment,
    options?: { expand?: boolean }
  ): void;
  removeQuestion(questionId: string): void;
  createQuestion(input: {
    questId: string;
    text: string;
    order: number;
  }): Promise<QuestionAdminFieldsFragment>;
  updateQuestion(input: {
    id: string;
    text: string;
    order: number;
  }): Promise<QuestionAdminFieldsFragment>;
  deleteQuestion(questionId: string): Promise<void>;
  createAnswer(input: {
    questionId: string;
    text: string;
    isCorrect: boolean;
  }): Promise<AnswerAdminFieldsFragment>;
  updateAnswer(input: {
    id: string;
    text: string;
    isCorrect: boolean;
  }): Promise<AnswerAdminFieldsFragment>;
  deleteAnswer(answerId: string): Promise<{ id: string; questionId: string }>;
  reset(): void;
}

function setupQuestContentEditorStore(options?: {
  queryResults?: Array<Observable<unknown>>;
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

  TestBed.configureTestingModule({
    providers: [
      QuestContentEditorStore,
      { provide: Apollo, useValue: apolloMock }
    ]
  });

  return {
    store: TestBed.inject(
      QuestContentEditorStore
    ) as QuestContentEditorStoreUnderTest,
    apolloMock
  };
}

describe('QuestContentEditorStore', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('loads questions and answers snapshot, normalizes ordering and builds view model counts', async () => {
    const snapshot = createSnapshot();
    const { store, apolloMock } = setupQuestContentEditorStore({
      queryResults: [
        of({
          data: createQuestionsQuery([
            snapshot.questions[1],
            snapshot.questions[0]
          ])
        }),
        of({
          data: createAnswersQuery([
            snapshot.answersByQuestionId['q-2'][0],
            snapshot.answersByQuestionId['q-1'][0],
            snapshot.answersByQuestionId['q-1'][1]
          ])
        })
      ]
    });

    store.setQuestId('  quest-1  ');
    await store.load();

    expect(apolloMock.query).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        variables: {
          args: {
            filter: { questId: 'quest-1' },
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
    expect(apolloMock.query).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        variables: {
          args: {
            filter: {
              questionIdIn: ['q-2', 'q-1']
            }
          }
        },
        fetchPolicy: 'network-only'
      })
    );
    expect(store.questId()).toBe('quest-1');
    expect(store.loadState()).toBe('ready');
    expect(store.errorMessage()).toBeNull();
    expect(store.questions().map((question) => question.id)).toEqual(['q-1', 'q-2']);
    expect(
      store.answersByQuestionId()['q-1'].map((answer) => answer.id)
    ).toEqual(['a-1', 'a-2']);
    expect(store.questionCount()).toBe(2);
    expect(store.answerCount()).toBe(3);
    expect(store.questionItems()).toEqual([
      expect.objectContaining({
        question: expect.objectContaining({ id: 'q-1', order: 1 }),
        answerCount: 2,
        correctAnswerCount: 1,
        isExpanded: false
      }),
      expect.objectContaining({
        question: expect.objectContaining({ id: 'q-2', order: 2 }),
        answerCount: 1,
        correctAnswerCount: 1,
        isExpanded: false
      })
    ]);
    expect(store.viewModel()).toEqual(
      expect.objectContaining({
        questId: 'quest-1',
        questionCount: 2,
        answerCount: 3
      })
    );
  });

  it('upserts questions with local reorder and compacts remaining orders after delete', () => {
    const snapshot = createSnapshot();
    const { store } = setupQuestContentEditorStore();

    store.setQuestId('quest-1');
    store.setContent(snapshot);
    store.toggleQuestion('q-2');

    store.upsertQuestion(
      createQuestion({
        id: 'q-3',
        questId: 'quest-1',
        order: 2,
        text: 'Inserted question'
      }),
      { expand: true }
    );

    expect(
      store.questions().map((question) => ({
        id: question.id,
        order: question.order
      }))
    ).toEqual([
      { id: 'q-1', order: 1 },
      { id: 'q-3', order: 2 },
      { id: 'q-2', order: 3 }
    ]);
    expect(store.answersByQuestionId()).toEqual({
      'q-1': [
        expect.objectContaining({ id: 'a-1' }),
        expect.objectContaining({ id: 'a-2' })
      ],
      'q-3': [],
      'q-2': [expect.objectContaining({ id: 'b-1' })]
    });
    expect(store.expandedQuestionIds().sort()).toEqual(['q-2', 'q-3']);

    store.removeQuestion('q-3');

    expect(
      store.questions().map((question) => ({
        id: question.id,
        order: question.order
      }))
    ).toEqual([
      { id: 'q-1', order: 1 },
      { id: 'q-2', order: 2 }
    ]);
    expect(Object.keys(store.answersByQuestionId()).sort()).toEqual(['q-1', 'q-2']);
    expect(store.expandedQuestionIds()).toEqual(['q-2']);
  });

  it('refresh keeps current content visible and preserves expanded context while applying fresh snapshot', async () => {
    const initialSnapshot = createSnapshot();
    const refreshedQuestions$ = new ReplaySubject<{
      data: QuestionsQuery;
    }>(1);
    const refreshedAnswers$ = new ReplaySubject<{
      data: AnswersQuery;
    }>(1);
    const { store } = setupQuestContentEditorStore({
      queryResults: [refreshedQuestions$, refreshedAnswers$]
    });

    store.setQuestId('quest-1');
    store.setContent(initialSnapshot);
    store.toggleQuestion('q-1');

    const refreshPromise = store.refresh({ expandQuestionId: 'q-2' });

    expect(store.loadState()).toBe('ready');
    expect(store.isRefreshing()).toBe(true);
    expect(store.questions().map((question) => question.text)).toEqual([
      'Question 1',
      'Question 2'
    ]);
    expect(store.expandedQuestionIds()).toEqual(['q-1']);

    refreshedQuestions$.next({
      data: createQuestionsQuery([
        createQuestion({ id: 'q-1', order: 1, text: 'Question 1 updated' }),
        createQuestion({ id: 'q-2', order: 2, text: 'Question 2 updated' })
      ])
    });
    refreshedAnswers$.next({
      data: createAnswersQuery([
        createAnswer({
          id: 'a-3',
          questionId: 'q-1',
          text: 'Gamma',
          isCorrect: true
        }),
        createAnswer({
          id: 'b-2',
          questionId: 'q-2',
          text: 'Delta',
          isCorrect: false
        })
      ])
    });

    await refreshPromise;

    expect(store.isRefreshing()).toBe(false);
    expect(store.loadState()).toBe('ready');
    expect(store.questions().map((question) => question.text)).toEqual([
      'Question 1 updated',
      'Question 2 updated'
    ]);
    expect(store.expandedQuestionIds().sort()).toEqual(['q-1', 'q-2']);
    expect(store.viewModel()).toEqual(
      expect.objectContaining({
        answerCount: 2,
        questionCount: 2
      })
    );
  });

  it('keeps current content during refresh failures and rethrows without wiping the snapshot', async () => {
    const snapshot = createSnapshot();
    const { store } = setupQuestContentEditorStore({
      queryResults: [throwError(() => new Error('network broken'))]
    });

    store.setQuestId('quest-1');
    store.setContent(snapshot);
    store.toggleQuestion('q-1');

    await expect(store.refresh()).rejects.toThrow('network broken');

    expect(store.loadState()).toBe('ready');
    expect(store.isRefreshing()).toBe(false);
    expect(store.errorMessage()).toBeNull();
    expect(store.questions().map((question) => question.id)).toEqual([
      'q-1',
      'q-2'
    ]);
    expect(store.expandedQuestionIds()).toEqual(['q-1']);
  });

  it('moves questions down during local reorder and ignores foreign or unknown question changes', () => {
    const snapshot = createSnapshot();
    const { store } = setupQuestContentEditorStore();

    store.setQuestId('quest-1');
    store.setContent(snapshot);

    store.upsertQuestion(
      createQuestion({
        id: 'q-1',
        questId: 'quest-1',
        order: 2,
        text: 'Question 1 moved'
      })
    );

    expect(
      store.questions().map((question) => ({
        id: question.id,
        order: question.order,
        text: question.text
      }))
    ).toEqual([
      { id: 'q-2', order: 1, text: 'Question 2' },
      { id: 'q-1', order: 2, text: 'Question 1 moved' }
    ]);

    store.upsertQuestion(
      createQuestion({
        id: 'foreign-question',
        questId: 'quest-2',
        order: 1,
        text: 'Ignored'
      })
    );
    store.removeQuestion('missing-question');

    expect(store.questions().map((question) => question.id)).toEqual([
      'q-2',
      'q-1'
    ]);
  });

  it('resets blank quest ids, keeps duplicate ids intact and collapses only when needed', () => {
    const snapshot = createSnapshot();
    const { store } = setupQuestContentEditorStore();

    store.setQuestId('quest-1');
    store.setContent(snapshot);
    store.toggleQuestion('q-1');

    store.setQuestId('  quest-1  ');

    expect(store.questId()).toBe('quest-1');
    expect(store.questions().map((question) => question.id)).toEqual([
      'q-1',
      'q-2'
    ]);
    expect(store.expandedQuestionIds()).toEqual(['q-1']);

    store.collapseAll();
    expect(store.expandedQuestionIds()).toEqual([]);

    store.collapseAll();
    expect(store.expandedQuestionIds()).toEqual([]);

    store.setQuestId('   ');

    expect(store.questId()).toBeNull();
    expect(store.loadState()).toBe('idle');
    expect(store.questions()).toEqual([]);
    expect(store.answersByQuestionId()).toEqual({});
  });

  it('ignores stale load responses after the quest context changes', async () => {
    const questions$ = new ReplaySubject<{ data: QuestionsQuery }>(1);
    const { store, apolloMock } = setupQuestContentEditorStore({
      queryResults: [questions$]
    });

    store.setQuestId('quest-1');
    const loadPromise = store.load();

    store.setQuestId('quest-2');
    questions$.next({
      data: createQuestionsQuery([
        createQuestion({ id: 'q-1', questId: 'quest-1', order: 1 })
      ])
    });

    await loadPromise;

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.questId()).toBe('quest-2');
    expect(store.loadState()).toBe('idle');
    expect(store.questions()).toEqual([]);
  });

  it('maps initial load failures to error state with a fallback message', async () => {
    const { store } = setupQuestContentEditorStore({
      queryResults: [throwError(() => new Error('query failed'))]
    });

    store.setQuestId('quest-1');
    await store.load();

    expect(store.loadState()).toBe('error');
    expect(store.questions()).toEqual([]);
    expect(store.answersByQuestionId()).toEqual({});
    expect(store.errorMessage()).toBe('query failed');
    expect(store.viewModel()).toBeNull();
  });

  it('exposes explicit loading and error transitions and fully resets back to idle', () => {
    const snapshot = createSnapshot();
    const { store } = setupQuestContentEditorStore();

    expect(store.isIdle()).toBe(true);
    expect(store.hasQuestions()).toBe(false);

    store.startLoading();
    expect(store.isIdle()).toBe(true);

    store.setLoadError('ignored without quest');
    expect(store.hasError()).toBe(false);

    store.setQuestId('quest-1');
    store.setContent(snapshot);
    store.toggleQuestion('q-1');

    store.startLoading();

    expect(store.isLoading()).toBe(true);
    expect(store.questions()).toEqual([]);
    expect(store.answersByQuestionId()).toEqual({});
    expect(store.expandedQuestionIds()).toEqual([]);

    store.setContent(snapshot);
    store.setLoadError('broken content');

    expect(store.hasError()).toBe(true);
    expect(store.errorMessage()).toBe('broken content');
    expect(store.viewModel()).toBeNull();

    store.reset();

    expect(store.isIdle()).toBe(true);
    expect(store.questId()).toBeNull();
    expect(store.questions()).toEqual([]);
    expect(store.answersByQuestionId()).toEqual({});
    expect(store.errorMessage()).toBeNull();
  });

  it('treats refresh from a non-ready state like a regular load and handles empty question snapshots', async () => {
    const { store, apolloMock } = setupQuestContentEditorStore({
      queryResults: [
        of({
          data: createQuestionsQuery([])
        })
      ]
    });

    store.setQuestId('quest-1');
    await store.refresh({ expandQuestionId: 'q-1' });

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(store.loadState()).toBe('ready');
    expect(store.isRefreshing()).toBe(false);
    expect(store.questions()).toEqual([]);
    expect(store.answersByQuestionId()).toEqual({});
    expect(store.expandedQuestionIds()).toEqual([]);
    expect(store.viewModel()).toEqual(
      expect.objectContaining({
        questId: 'quest-1',
        questionCount: 0,
        answerCount: 0
      })
    );
  });

  it('creates and updates questions through mutations while preserving local order and expanded context', async () => {
    const snapshot = createSnapshot();
    const createdQuestion = createQuestion({
      id: 'q-3',
      questId: 'quest-1',
      order: 2,
      text: 'Inserted question'
    });
    const updatedQuestion = createQuestion({
      id: 'q-1',
      questId: 'quest-1',
      order: 3,
      text: 'Question 1 moved'
    });
    const { store, apolloMock } = setupQuestContentEditorStore();

    store.setQuestId('quest-1');
    store.setContent(snapshot);
    store.toggleQuestion('q-2');

    apolloMock.mutate
      .mockReturnValueOnce(
        of({
          data: {
            questionCreate: makeFragmentData(
              createdQuestion,
              QuestionAdminFieldsFragmentDoc
            )
          }
        })
      )
      .mockReturnValueOnce(
        of({
          data: {
            questionUpdate: makeFragmentData(
              updatedQuestion,
              QuestionAdminFieldsFragmentDoc
            )
          }
        })
      );

    const created = await store.createQuestion({
      questId: 'quest-1',
      text: 'Inserted question',
      order: 2
    });
    const updated = await store.updateQuestion({
      id: 'q-1',
      text: 'Question 1 moved',
      order: 3
    });

    expect(created.id).toBe('q-3');
    expect(updated.id).toBe('q-1');
    expect(apolloMock.mutate).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        variables: {
          input: {
            questId: 'quest-1',
            text: 'Inserted question',
            order: 2
          }
        }
      })
    );
    expect(apolloMock.mutate).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        variables: {
          id: 'q-1',
          input: {
            text: 'Question 1 moved',
            order: 3
          }
        }
      })
    );
    expect(
      store.questions().map((question) => ({
        id: question.id,
        order: question.order
      }))
    ).toEqual([
      { id: 'q-3', order: 1 },
      { id: 'q-2', order: 2 },
      { id: 'q-1', order: 3 }
    ]);
    expect(store.expandedQuestionIds().sort()).toEqual(['q-1', 'q-2', 'q-3']);
  });

  it('creates, updates, and deletes answers through mutations while keeping answer lists normalized', async () => {
    const snapshot = createSnapshot();
    const createdAnswer = createAnswer({
      id: 'a-3',
      questionId: 'q-1',
      text: 'Bravo',
      isCorrect: false
    });
    const updatedAnswer = createAnswer({
      id: 'a-2',
      questionId: 'q-1',
      text: 'Omega',
      isCorrect: true
    });
    const { store, apolloMock } = setupQuestContentEditorStore();

    store.setQuestId('quest-1');
    store.setContent(snapshot);

    apolloMock.mutate
      .mockReturnValueOnce(
        of({
          data: {
            answerCreate: makeFragmentData(
              createdAnswer,
              AnswerAdminFieldsFragmentDoc
            )
          }
        })
      )
      .mockReturnValueOnce(
        of({
          data: {
            answerUpdate: makeFragmentData(
              updatedAnswer,
              AnswerAdminFieldsFragmentDoc
            )
          }
        })
      )
      .mockReturnValueOnce(
        of({
          data: {
            answerDelete: {
              id: 'a-1',
              questionId: 'q-1'
            }
          }
        })
      );

    await store.createAnswer({
      questionId: 'q-1',
      text: 'Bravo',
      isCorrect: false
    });
    await store.updateAnswer({
      id: 'a-2',
      text: 'Omega',
      isCorrect: true
    });
    const deleted = await store.deleteAnswer('a-1');

    expect(apolloMock.mutate).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        variables: {
          input: {
            questionId: 'q-1',
            text: 'Bravo',
            isCorrect: false
          }
        }
      })
    );
    expect(apolloMock.mutate).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        variables: {
          id: 'a-2',
          input: {
            text: 'Omega',
            isCorrect: true
          }
        }
      })
    );
    expect(deleted).toEqual({ id: 'a-1', questionId: 'q-1' });
    expect(
      store.answersByQuestionId()['q-1'].map((answer) => ({
        id: answer.id,
        text: answer.text,
        isCorrect: answer.isCorrect
      }))
    ).toEqual([
      { id: 'a-3', text: 'Bravo', isCorrect: false },
      { id: 'a-2', text: 'Omega', isCorrect: true }
    ]);
    expect(store.questionItems()[0]).toEqual(
      expect.objectContaining({
        answerCount: 2,
        correctAnswerCount: 1
      })
    );
  });

  it('deletes questions through mutations and throws stable fallback errors for missing mutation payloads', async () => {
    const snapshot = createSnapshot();
    const successSetup = setupQuestContentEditorStore();

    successSetup.store.setQuestId('quest-1');
    successSetup.store.setContent(snapshot);
    successSetup.apolloMock.mutate.mockReturnValueOnce(
      of({
        data: {
          questionDelete: { id: 'q-1' }
        }
      })
    );

    await successSetup.store.deleteQuestion('q-1');

    expect(successSetup.store.questions().map((question) => question.id)).toEqual([
      'q-2'
    ]);
    expect(successSetup.store.answersByQuestionId()).toEqual({
      'q-2': [expect.objectContaining({ id: 'b-1' })]
    });

    const createQuestionSetup = setupQuestContentEditorStore();
    createQuestionSetup.apolloMock.mutate.mockReturnValueOnce(of({ data: {} }));
    await expect(
      createQuestionSetup.store.createQuestion({
        questId: 'quest-1',
        text: 'Question',
        order: 1
      })
    ).rejects.toThrow('Не удалось получить созданный вопрос.');

    const updateQuestionSetup = setupQuestContentEditorStore();
    updateQuestionSetup.apolloMock.mutate.mockReturnValueOnce(of({ data: {} }));
    await expect(
      updateQuestionSetup.store.updateQuestion({
        id: 'q-1',
        text: 'Question',
        order: 1
      })
    ).rejects.toThrow('Не удалось получить обновлённый вопрос.');

    const createAnswerSetup = setupQuestContentEditorStore();
    createAnswerSetup.apolloMock.mutate.mockReturnValueOnce(of({ data: {} }));
    await expect(
      createAnswerSetup.store.createAnswer({
        questionId: 'q-1',
        text: 'Answer',
        isCorrect: false
      })
    ).rejects.toThrow('Не удалось получить созданный ответ.');

    const updateAnswerSetup = setupQuestContentEditorStore();
    updateAnswerSetup.apolloMock.mutate.mockReturnValueOnce(of({ data: {} }));
    await expect(
      updateAnswerSetup.store.updateAnswer({
        id: 'a-1',
        text: 'Answer',
        isCorrect: false
      })
    ).rejects.toThrow('Не удалось получить обновлённый ответ.');

    const deleteAnswerSetup = setupQuestContentEditorStore();
    deleteAnswerSetup.apolloMock.mutate.mockReturnValueOnce(of({ data: {} }));
    await expect(deleteAnswerSetup.store.deleteAnswer('a-1')).rejects.toThrow(
      'Не удалось подтвердить удаление ответа.'
    );

    const deleteQuestionSetup = setupQuestContentEditorStore();
    deleteQuestionSetup.apolloMock.mutate.mockReturnValueOnce(of({ data: {} }));
    await expect(deleteQuestionSetup.store.deleteQuestion('q-1')).rejects.toThrow(
      'Не удалось подтвердить удаление вопроса.'
    );
  });

  it('ignores answer mutations that target questions outside the current snapshot', async () => {
    const snapshot = createSnapshot();
    const foreignCreatedAnswer = createAnswer({
      id: 'foreign-answer',
      questionId: 'foreign-question',
      text: 'Ignored answer',
      isCorrect: true
    });
    const foreignUpdatedAnswer = createAnswer({
      id: 'foreign-answer-2',
      questionId: 'foreign-question',
      text: 'Ignored update',
      isCorrect: false
    });
    const { store, apolloMock } = setupQuestContentEditorStore();

    store.setQuestId('quest-1');
    store.setContent(snapshot);

    apolloMock.mutate
      .mockReturnValueOnce(
        of({
          data: {
            answerCreate: makeFragmentData(
              foreignCreatedAnswer,
              AnswerAdminFieldsFragmentDoc
            )
          }
        })
      )
      .mockReturnValueOnce(
        of({
          data: {
            answerUpdate: makeFragmentData(
              foreignUpdatedAnswer,
              AnswerAdminFieldsFragmentDoc
            )
          }
        })
      )
      .mockReturnValueOnce(
        of({
          data: {
            answerDelete: {
              id: 'missing-answer',
              questionId: 'foreign-question'
            }
          }
        })
      );

    await store.createAnswer({
      questionId: 'q-1',
      text: 'Ignored answer',
      isCorrect: true
    });
    await store.updateAnswer({
      id: 'a-1',
      text: 'Ignored update',
      isCorrect: false
    });
    await store.deleteAnswer('missing-answer');

    expect(store.answersByQuestionId()['q-1'].map((answer) => answer.id)).toEqual([
      'a-1',
      'a-2'
    ]);
    expect(store.answerCount()).toBe(3);
    expect(store.loadState()).toBe('ready');
  });
});
